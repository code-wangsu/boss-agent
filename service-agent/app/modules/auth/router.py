from fastapi import APIRouter, BackgroundTasks, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.infra.database import get_session
from app.modules.auth.schemas import (
    ChangePasswordRequest, LoginRequest, LoginResponse, PasswordResetConfirm,
    PasswordResetRequest, RegisterRequest, UserResponse,
)
from app.modules.auth.service import AuthService, unauthorized

router = APIRouter(prefix="/api/v1/auth", tags=["用户认证"])
bearer = HTTPBearer(auto_error=False)


def get_auth_service(session: AsyncSession = Depends(get_session)) -> AuthService:
    return AuthService(session)


@router.post("/login", response_model=LoginResponse)
async def login(
    credentials: LoginRequest, service: AuthService = Depends(get_auth_service)
) -> LoginResponse:
    return await service.login(credentials)


def require_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> str:
    if credentials is None:
        raise unauthorized("请先登录")
    return credentials.credentials


async def get_current_user(
    token: str = Depends(require_token),
    service: AuthService = Depends(get_auth_service),
) -> UserResponse:
    return await service.get_current_user(token)


@router.get("/me", response_model=UserResponse)
async def me(user: UserResponse = Depends(get_current_user)) -> UserResponse:
    return user



@router.post("/register", response_model=UserResponse, status_code=201)
async def register(
    request: RegisterRequest, service: AuthService = Depends(get_auth_service)
) -> UserResponse:
    return await service.register(request)


@router.post("/logout", status_code=204)
async def logout(
    token: str = Depends(require_token), service: AuthService = Depends(get_auth_service)
) -> None:
    await service.logout(token)


@router.post("/change-password", status_code=204)
async def change_password(
    request: ChangePasswordRequest,
    token: str = Depends(require_token),
    service: AuthService = Depends(get_auth_service),
) -> None:
    await service.change_password(
        token, request.current_password.get_secret_value(), request.new_password.get_secret_value()
    )


@router.post("/request-password-reset", status_code=202)
async def request_password_reset(
    request: PasswordResetRequest,
    background_tasks: BackgroundTasks,
    service: AuthService = Depends(get_auth_service),
) -> dict[str, str]:
    delivery = await service.prepare_password_reset(str(request.email))
    if delivery is not None:
        background_tasks.add_task(AuthService.deliver_password_reset, *delivery)
    return {"message": "如果邮箱关联有效账户，重置凭证将发送到该邮箱"}


@router.post("/reset-password", status_code=204)
async def reset_password(
    request: PasswordResetConfirm, service: AuthService = Depends(get_auth_service)
) -> None:
    await service.reset_password(request.token.get_secret_value(), request.new_password.get_secret_value())
