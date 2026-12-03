from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, field_validator

UserStatus = Literal["active", "disabled"]


class UserCreateRequest(BaseModel):
    """新增用户请求体"""

    username: str = Field(min_length=1, max_length=80)
    email: EmailStr = Field(max_length=160)
    password: SecretStr = Field(min_length=6, max_length=256)
    display_name: str | None = Field(default=None, max_length=100)
    status: UserStatus = "active"

    @field_validator("username")
    @classmethod
    def strip_username(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("用户名不能为空白字符")
        return cleaned

    @field_validator("display_name")
    @classmethod
    def strip_display_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class UserUpdateRequest(BaseModel):
    """修改用户请求体"""

    username: str | None = Field(default=None, min_length=1, max_length=80)
    email: EmailStr | None = Field(default=None, max_length=160)
    password: SecretStr | None = Field(default=None, min_length=6, max_length=256)
    display_name: str | None = Field(default=None, max_length=100)
    status: UserStatus | None = None

    @field_validator("username")
    @classmethod
    def strip_username(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("用户名不能为空白字符")
        return cleaned

    @field_validator("display_name")
    @classmethod
    def strip_display_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class UserAdminResponse(BaseModel):
    """用户管理列表与详情响应体"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    display_name: str | None = None
    status: str
    created_at: datetime | None = None
    updated_at: datetime | None = None


class UserPageResponse(BaseModel):
    items: list[UserAdminResponse]
    total: int
    page: int
    page_size: int
