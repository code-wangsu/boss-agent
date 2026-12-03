import json
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

ProductStatus = Literal["active", "inactive"]


def _clean_highlights(value: list[str] | None) -> list[str] | None:
    if value is None:
        return None
    cleaned = [item.strip() for item in value if item and item.strip()]
    return cleaned


class ProductCreateRequest(BaseModel):
    """新增保险产品请求体"""

    name: str = Field(min_length=1, max_length=200)
    clause_name: str = Field(min_length=1, max_length=300)
    category: str = Field(min_length=1, max_length=50)
    insurer: str = Field(min_length=1, max_length=120)
    image_url: str | None = None
    description: str | None = None
    min_premium: Decimal | None = Field(default=None, ge=0)
    max_premium: Decimal | None = Field(default=None, ge=0)
    target_group: str | None = Field(default=None, max_length=300)
    highlights: list[str] | None = None
    status: ProductStatus = "active"

    @field_validator("name", "clause_name", "category", "insurer")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned

    @field_validator("highlights")
    @classmethod
    def normalize_highlights(cls, value: list[str] | None) -> list[str] | None:
        return _clean_highlights(value)

    @model_validator(mode="after")
    def validate_premium_range(self) -> "ProductCreateRequest":
        if (
            self.min_premium is not None
            and self.max_premium is not None
            and self.max_premium < self.min_premium
        ):
            raise ValueError("最高保费不能小于最低保费")
        return self


class ProductUpdateRequest(BaseModel):
    """修改保险产品请求体"""

    name: str | None = Field(default=None, min_length=1, max_length=200)
    clause_name: str | None = Field(default=None, min_length=1, max_length=300)
    category: str | None = Field(default=None, min_length=1, max_length=50)
    insurer: str | None = Field(default=None, min_length=1, max_length=120)
    image_url: str | None = None
    description: str | None = None
    min_premium: Decimal | None = Field(default=None, ge=0)
    max_premium: Decimal | None = Field(default=None, ge=0)
    target_group: str | None = Field(default=None, max_length=300)
    highlights: list[str] | None = None
    status: ProductStatus | None = None

    @field_validator("name", "clause_name", "category", "insurer")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned

    @field_validator("highlights")
    @classmethod
    def normalize_highlights(cls, value: list[str] | None) -> list[str] | None:
        return _clean_highlights(value)

    @model_validator(mode="after")
    def validate_premium_range(self) -> "ProductUpdateRequest":
        if (
            self.min_premium is not None
            and self.max_premium is not None
            and self.max_premium < self.min_premium
        ):
            raise ValueError("最高保费不能小于最低保费")
        return self


class ProductResponse(BaseModel):
    """保险产品响应结果

    可空字段与数据库 / ORM 保持一致（image_url、description、highlights 均允许 NULL），
    否则查到空值时会抛 ResponseValidationError 导致 500。
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    clause_name: str
    category: str
    insurer: str
    image_url: str | None
    description: str | None
    min_premium: Decimal | None
    max_premium: Decimal | None
    target_group: str | None
    highlights: list[str] | None
    status: str
    created_at: datetime | None = None
    updated_at: datetime | None = None

    @field_validator("highlights", mode="before")
    @classmethod
    def parse_highlights(cls, value: object) -> object:
        if isinstance(value, str):
            return json.loads(value)
        return value


class ProductPageResponse(BaseModel):
    items: list[ProductResponse]
    total: int
    page: int
    page_size: int
