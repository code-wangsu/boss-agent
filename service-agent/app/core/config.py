
from pathlib import Path

from pydantic import Field, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL

# 项目根目录中的 .env
APP_ROOT = Path(__file__).resolve().parents[2]

class EnvSettings(BaseSettings):
    """公共settings，配置.env文件位置"""
    model_config = SettingsConfigDict(
        env_file=(APP_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

class AppSettings(EnvSettings):
    """应用相关配置"""
    name: str = Field(alias="APP_NAME")
    host: str = Field(alias="APP_HOST", default="127.0.0.1")
    port: int = Field(alias="APP_PORT", default=8001)
    debug: bool = Field(alias="APP_DEBUG", default=True, description="是否开启FastAPI的DEBUG模式")

class DatabaseSettings(EnvSettings):
    """MySQL 连接和连接池配置。"""

    """数据库相关配置"""
    host: str = Field(alias="DB_HOST", default="43.143.111.113")
    port: int = Field(alias="DB_PORT", default=3306)
    echo: bool = Field(alias="DB_ECHO", default=False)
    pool_size: int = Field(alias="DB_POOL_SIZE", default=5, ge=0)
    max_overflow: int = Field(alias="DB_MAX_OVERFLOW", default=10, ge=-1)
    pool_recycle: int = Field(alias="DB_POOL_RECYCLE", default=1800, ge=-1)
    name: str = Field(alias="DB_NAME", default="insurance_biz")
    user: str = Field(alias="DB_USER", default="root")
    password: str = Field(alias="DB_PASSWORD", default="insurance123")

    def build_url(self, scheme: str) -> str:
        # 自动拼接url路径
        return URL.create(
            drivername=scheme,
            host=self.host,
            port=self.port,
            username=self.user,
            password=self.password,
            database=self.name,
            query={"charset": "utf8mb4"},
        ).render_as_string(hide_password=False)

    @computed_field
    @property
    def get_url(self) -> str:
        return self.build_url("mysql+aiomysql")

    @computed_field
    @property
    def get_checkpointer_url(self) -> str:
        return self.build_url("mysql")


class LLMSettings(EnvSettings):
    """模型相关配置"""
    api_key: str = Field(alias="DEEPSEEK_API_KEY")
    chat_model: str = Field(alias="CHAT_MODEL", default="DeepSeek-V4.1-Flash")
    base_url: str = Field(alias="BASE_URL", default="https://agi.tongji.edu.cn/v1")

class LoggingSettings(EnvSettings):
    """日志相关配置"""
    level: str = Field(alias="LOGGING_LEVEL", default="INFO")


class CosSettings(EnvSettings):
    """腾讯云 COS 对象存储配置"""
    secret_id: str = Field(alias="COS_SECRET_ID", default="")
    secret_key: str = Field(alias="COS_SECRET_KEY", default="")
    region: str = Field(alias="COS_REGION", default="ap-beijing")
    bucket: str = Field(alias="COS_BUCKET", default="")
    scheme: str = Field(alias="COS_SCHEME", default="https")
    token: str | None = Field(alias="COS_TOKEN", default=None)
    prefix: str = Field(alias="COS_PREFIX", default="products")
    public_base_url: str = Field(alias="COS_PUBLIC_BASE_URL", default="")


class Settings(BaseSettings):
    app: AppSettings = Field(default_factory=AppSettings)
    db: DatabaseSettings = Field(default_factory=DatabaseSettings)
    llm: LLMSettings = Field(default_factory=LLMSettings)
    logging: LoggingSettings = Field(default_factory=LoggingSettings)
    cos: CosSettings = Field(default_factory=CosSettings)

# 直接初始化 Settings 类
settings = Settings()
