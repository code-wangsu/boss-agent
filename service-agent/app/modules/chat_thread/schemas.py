from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, StringConstraints


ThreadTitle = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)
]


class ChatThreadCreateRequest(BaseModel):
    """新增会话schema"""
    title: ThreadTitle = "新会话"


class ChatThreadUpdateRequest(BaseModel):
    """编辑时必须提供新标题。"""

    title: ThreadTitle


class ChatThreadCreateResponse(BaseModel):
    """会话响应"""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    created_at: datetime
    updated_at: datetime
