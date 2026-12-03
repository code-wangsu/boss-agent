import hmac
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from uuid import uuid4

import jwt
from fastapi import HTTPException
from jwt.exceptions import InvalidTokenError
from pydantic import Field, SecretStr
from pwdlib import PasswordHash
from pwdlib.exceptions import UnknownHashError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.core.config import EnvSettings
from app.infra.redis_sessions import login_sessions
from app.modules.auth.mail import send_reset_token
from app.modules.auth.models import User
from app.modules.auth.repository import UserRepository
from app.modules.auth.schemas import LoginRequest, LoginResponse, RegisterRequest, UserResponse

algorithm = "HS256"
issuer = "service-agent"
token_lifetime = timedelta(minutes=30)
reset_lifetime = timedelta(minutes=15)


class AuthSettings(EnvSettings):
    jwt_secret: SecretStr | None = Field(default=None, alias="JWT_SECRET")
    smtp_host: str = Field(default="", alias="AUTH_SMTP_HOST")
    smtp_port: int = Field(default=465, alias="AUTH_SMTP_PORT")
    smtp_username: str = Field(default="", alias="AUTH_SMTP_USERNAME")
    smtp_password: SecretStr = Field(default=SecretStr(""), alias="AUTH_SMTP_PASSWORD")
    smtp_from: str = Field(default="", alias="AUTH_SMTP_FROM")


auth_settings = AuthSettings()


def signing_key() -> str:
    secret = auth_settings.jwt_secret
    if secret is None or len(secret.get_secret_value().encode()) < 32:
        raise HTTPException(status_code=503, detail="JWT 签名密钥未配置")
    return secret.get_secret_value()


def unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=401, detail=detail, headers={"WWW-Authenticate": "Bearer"}
    )


@lru_cache
def password_verifier() -> tuple[PasswordHash, str]:
    from pwdlib.hashers.argon2 import Argon2Hasher
    from pwdlib.hashers.bcrypt import BcryptHasher

    verifier = PasswordHash((Argon2Hasher(), BcryptHasher()))
    return verifier, verifier.hash("invalid-account-placeholder")


def verify_password(password: str, stored_hash: str | None) -> bool:
    verifier, dummy_hash = password_verifier()
    candidate_hash = stored_hash or dummy_hash
    if candidate_hash.startswith(("$2a$", "$2b$", "$2y$")) and len(password.encode()) > 72:
        return False
    try:
        return verifier.verify(password, candidate_hash) and stored_hash is not None
    except (UnknownHashError, ValueError):
        return False


def hash_password(password: str) -> str:
    return password_verifier()[0].hash(password)


def public_user(row: User) -> UserResponse:
    return UserResponse(
        id=row.id, username=row.username, email=row.email, displayName=row.display_name
    )


def password_stamp(user: User, secret: str) -> str:
    return hmac.digest(secret.encode(), user.password_hash.encode(), "sha256").hex()


def issue_token(
    user: User, purpose: str, lifetime: timedelta, *, jti: str | None = None
) -> str:
    secret = signing_key()
    now = datetime.now(UTC)
    return jwt.encode(
        {
            "sub": str(user.id),
            "iss": issuer,
            "aud": purpose,
            "jti": jti or uuid4().hex,
            "pwd": password_stamp(user, secret),
            "iat": now,
            "exp": now + lifetime,
        },
        secret,
        algorithm=algorithm,
    )


class AuthService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repository = UserRepository(session)

    async def register(self, request: RegisterRequest) -> UserResponse:
        password_hash = await run_in_threadpool(hash_password, request.password.get_secret_value())
        user = User(
            username=request.username,
            email=str(request.email),
            display_name=request.displayName,
            password_hash=password_hash,
            status="active",
        )
        try:
            await self.repository.add_user(user)
            response = public_user(user)
            await self.session.commit()
        except IntegrityError as exc:
            await self.session.rollback()
            if getattr(exc.orig, "args", (None,))[0] != 1062:
                raise
            raise HTTPException(status_code=409, detail="用户名或邮箱已存在") from None
        return response

    async def login(self, credentials: LoginRequest) -> LoginResponse:
        signing_key()
        user = await self.repository.find_by_username(credentials.username.strip())
        valid = await run_in_threadpool(
            verify_password,
            credentials.password.get_secret_value(),
            user.password_hash if user is not None else None,
        )
        if user is None or user.status != "active" or not valid:
            raise unauthorized("用户名或密码错误")
        jti = uuid4().hex
        token = issue_token(user, "access", token_lifetime, jti=jti)
        await login_sessions.create(jti, user.id, int(token_lifetime.total_seconds()))
        return LoginResponse(
            access_token=token,
            expires_in=int(token_lifetime.total_seconds()),
            user=public_user(user),
        )

    async def _validate_token(
        self, token: str, purpose: str, *, lock: bool = False
    ) -> tuple[User, str, datetime]:
        secret = signing_key()
        invalid = unauthorized("凭证已过期或无效")
        try:
            claims = jwt.decode(
                token, secret, algorithms=[algorithm], issuer=issuer, audience=purpose,
                options={"require": ["sub", "iss", "aud", "iat", "exp", "jti", "pwd"]},
            )
            user_id = int(claims["sub"])
            if not 1 <= user_id < 2**63 or not isinstance(claims["pwd"], str):
                raise ValueError
            expires_at = datetime.fromtimestamp(claims["exp"], UTC)
        except (InvalidTokenError, ValueError, TypeError, OverflowError, OSError):
            raise invalid from None

        user = await self.repository.find_active_by_id(user_id, lock=lock)
        if user is None or not hmac.compare_digest(claims["pwd"], password_stamp(user, secret)):
            raise invalid
        jti = claims["jti"]
        if purpose == "access" and not await login_sessions.matches(jti, user_id):
            raise invalid
        return user, jti, expires_at

    async def get_current_user(self, token: str) -> UserResponse:
        user, _, _ = await self._validate_token(token, "access")
        return public_user(user)

    async def logout(self, token: str) -> None:
        _, jti, _ = await self._validate_token(token, "access")
        await login_sessions.delete(jti)

    async def change_password(self, token: str, current: str, new: str) -> None:
        user, _, _ = await self._validate_token(token, "access", lock=True)
        if not await run_in_threadpool(verify_password, current, user.password_hash):
            raise unauthorized("当前密码错误")
        await self._set_password(user, new)

    async def prepare_password_reset(self, email: str) -> tuple[str, str] | None:
        signing_key()
        if not auth_settings.smtp_host or not auth_settings.smtp_from:
            raise HTTPException(status_code=503, detail="密码重置邮件服务未配置")
        user = await self.repository.find_active_by_email(email)
        if user is None:
            return None
        return user.email, issue_token(user, "password-reset", reset_lifetime)

    @staticmethod
    def deliver_password_reset(email: str, token: str) -> None:
        send_reset_token(
            auth_settings.smtp_host, auth_settings.smtp_port, auth_settings.smtp_username,
            auth_settings.smtp_password.get_secret_value(), auth_settings.smtp_from, email, token,
        )

    async def reset_password(self, token: str, new: str) -> None:
        user, _, expires_at = await self._validate_token(token, "password-reset", lock=True)
        if expires_at <= datetime.now(UTC):
            raise unauthorized("凭证已过期或无效")
        await self._set_password(user, new)

    async def _set_password(self, user: User, new: str) -> None:
        user.password_hash = await run_in_threadpool(hash_password, new)
        await self.session.commit()
