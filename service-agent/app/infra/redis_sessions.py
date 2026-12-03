from asyncio import timeout

from fastapi import HTTPException
from pydantic import Field, SecretStr
from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import EnvSettings
from app.core.logging import get_logger

logger = get_logger(__name__)


class RedisSettings(EnvSettings):
    host: str = Field(default="127.0.0.1", alias="REDIS_HOST", min_length=1)
    port: int = Field(default=6379, alias="REDIS_PORT", ge=1, le=65535)
    db: int = Field(default=0, alias="REDIS_DB", ge=0)
    username: str = Field(default="", alias="REDIS_USERNAME")
    password: SecretStr = Field(default=SecretStr(""), alias="REDIS_PASSWORD")
    ssl: bool = Field(default=False, alias="REDIS_SSL")


class LoginSessions:
    """用 JWT 的 jti 保存登录会话，仅记录用户 ID 和过期时间。"""

    def __init__(self, settings: RedisSettings) -> None:
        self.client = Redis(
            host=settings.host,
            port=settings.port,
            db=settings.db,
            username=settings.username or None,
            password=settings.password.get_secret_value() or None,
            ssl=settings.ssl,
            decode_responses=True,
            socket_connect_timeout=2,
            socket_timeout=2,
        )

    @staticmethod
    def key(jti: str) -> str:
        return f"service-agent:auth:session:{jti}"

    async def create(self, jti: str, user_id: int, ttl_seconds: int) -> None:
        try:
            await self.client.set(self.key(jti), str(user_id), ex=ttl_seconds)
        except RedisError as exc:
            raise HTTPException(status_code=503, detail="登录服务暂时不可用") from exc

    async def matches(self, jti: str, user_id: int) -> bool:
        try:
            value = await self.client.get(self.key(jti))
        except RedisError as exc:
            raise HTTPException(status_code=503, detail="登录服务暂时不可用") from exc
        return value == str(user_id)

    async def delete(self, jti: str) -> None:
        try:
            await self.client.delete(self.key(jti))
        except RedisError as exc:
            raise HTTPException(status_code=503, detail="登录服务暂时不可用") from exc


login_sessions = LoginSessions(RedisSettings())


async def check_redis_sessions() -> None:
    """启动时用现有登录会话连接池验证 Redis 是否可用。"""
    try:
        async with timeout(3):
            await login_sessions.client.ping()
    except (RedisError, TimeoutError) as exc:
        logger.warning(
            "Redis 连接失败，登录请求将重试连接",
            error_type=type(exc).__name__,
        )
    else:
        logger.info("Redis 连接成功")


async def close_redis_sessions() -> None:
    await login_sessions.client.aclose()
