import json
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_UPLOAD_BYTES = 20 * 1024 * 1024

UploadStatus = Literal["uploading", "merging", "completed", "failed"]


class FileUploadResponse(BaseModel):
    """单文件直传 COS 响应体"""

    url: str
    key: str
    filename: str
    size: int
    content_type: str | None = None


class MultipartInitRequest(BaseModel):
    """初始化断点续传任务请求体"""

    file_name: str = Field(min_length=1, max_length=255)
    file_size: int = Field(gt=0, le=MAX_UPLOAD_BYTES)
    content_type: str | None = Field(default=None, max_length=120)
    module: str = Field(default="系统文件", min_length=1, max_length=60)
    uploader: str = Field(default="系统管理员", min_length=1, max_length=80)
    remark: str | None = Field(default=None, max_length=500)
    file_hash: str | None = Field(default=None, max_length=64)
    total_chunks: int = Field(ge=1, le=500)

    @field_validator("file_name", "module", "uploader")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned


class FileUpdateRequest(BaseModel):
    """修改文件元数据请求体"""

    file_name: str | None = Field(default=None, min_length=1, max_length=255)
    module: str | None = Field(default=None, min_length=1, max_length=60)
    remark: str | None = Field(default=None, max_length=500)

    @field_validator("file_name", "module")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("字段不能为空白字符")
        return cleaned


class FileProgressResponse(BaseModel):
    """文件上传进度轮询响应体"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    upload_progress: int
    upload_status: str
    uploaded_chunks: int
    total_chunks: int
    uploaded_chunk_indices: list[int] | None = None
    cos_url: str
    error_message: str | None = None

    @field_validator("uploaded_chunk_indices", mode="before")
    @classmethod
    def parse_indices(cls, value: object) -> object:
        if isinstance(value, str):
            return json.loads(value)
        return value


class FileRecordResponse(BaseModel):
    """文件管理列表/详情响应体"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    file_name: str
    original_name: str
    file_type: str
    content_type: str | None
    file_size: int
    module: str
    uploader: str
    remark: str | None
    cos_key: str
    cos_url: str
    upload_id: str | None
    file_hash: str | None
    total_chunks: int
    uploaded_chunks: int
    uploaded_chunk_indices: list[int] | None = None
    upload_progress: int
    upload_status: str
    error_message: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    @field_validator("uploaded_chunk_indices", mode="before")
    @classmethod
    def parse_indices(cls, value: object) -> object:
        if isinstance(value, str):
            return json.loads(value)
        return value


class FilePageResponse(BaseModel):
    items: list[FileRecordResponse]
    total: int
    page: int
    page_size: int
