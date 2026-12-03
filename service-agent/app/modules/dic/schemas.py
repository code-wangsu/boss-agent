from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

DictStatus = Literal["enabled", "disabled"]
TagType = Literal["primary", "success", "warning", "danger", "info"]


class DictTypeCreateRequest(BaseModel):
    """新增字典分类请求体"""

    code: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=120)
    status: DictStatus = "enabled"
    remark: str | None = Field(default=None, max_length=500)

    @field_validator("code", "name")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned


class DictTypeUpdateRequest(BaseModel):
    """修改字典分类请求体"""

    name: str | None = Field(default=None, min_length=1, max_length=120)
    status: DictStatus | None = None
    remark: str | None = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned


class DictTypeResponse(BaseModel):
    """字典分类响应体"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    status: str
    remark: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class DictItemCreateRequest(BaseModel):
    """新增字典项请求体"""

    dict_code: str = Field(min_length=1, max_length=80)
    label: str = Field(min_length=1, max_length=120)
    value: str = Field(min_length=1, max_length=120)
    tag_type: TagType | None = None
    sort: int = Field(default=1, ge=0, le=9999)
    status: DictStatus = "enabled"
    remark: str | None = Field(default=None, max_length=500)

    @field_validator("dict_code", "label", "value")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned


class DictItemUpdateRequest(BaseModel):
    """修改字典项请求体"""

    label: str | None = Field(default=None, min_length=1, max_length=120)
    value: str | None = Field(default=None, min_length=1, max_length=120)
    tag_type: TagType | None = None
    sort: int | None = Field(default=None, ge=0, le=9999)
    status: DictStatus | None = None
    remark: str | None = Field(default=None, max_length=500)

    @field_validator("label", "value")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned


class DictItemResponse(BaseModel):
    """字典项响应体"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    dict_code: str
    label: str
    value: str
    tag_type: str | None = None
    sort: int
    status: str
    remark: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class DictItemPageResponse(BaseModel):
    items: list[DictItemResponse]
    total: int
    page: int
    page_size: int
