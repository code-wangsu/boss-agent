from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas import ApiResponse, created, deleted, ok, updated
from app.infra.database import get_session
from app.modules.auth.router import get_current_user
from app.modules.auth.schemas import UserResponse
from app.modules.chat_thread.schemas import (
    ChatThreadCreateRequest,
    ChatThreadCreateResponse,
    ChatThreadUpdateRequest,
)
from app.modules.chat_thread.service import ChatThreadService

router = APIRouter(prefix="/api/v1/chat-threads", tags=["会话"])


async def get_chat_session(session: AsyncSession = Depends(get_session)) -> ChatThreadService:
    return ChatThreadService(session)


@router.post("", response_model=ApiResponse[ChatThreadCreateResponse])
async def create_chat_thread(
    request: ChatThreadCreateRequest,
    user: UserResponse = Depends(get_current_user),
    service: ChatThreadService = Depends(get_chat_session),
):
    return created(await service.add(title=request.title, user_id=user.id))


@router.get("", response_model=ApiResponse[list[ChatThreadCreateResponse]])
async def list_chat_threads(
    user: UserResponse = Depends(get_current_user),
    service: ChatThreadService = Depends(get_chat_session),
):
    """按当前登录用户查询会话列表。"""
    return ok(await service.list_by_user(user.id))


@router.get("/{thread_id}", response_model=ApiResponse[ChatThreadCreateResponse])
async def get_chat_thread(
    thread_id: UUID,
    user: UserResponse = Depends(get_current_user),
    service: ChatThreadService = Depends(get_chat_session),
):
    """查询会话详情，会话不存在或归属其他用户时统一返回 404。"""
    thread = await service.get(thread_id, user.id)
    if thread is None:
        raise HTTPException(status_code=404, detail="会话不存在")
    return ok(thread)


@router.patch("/{thread_id}", response_model=ApiResponse[ChatThreadCreateResponse])
async def update_chat_thread(
    thread_id: UUID,
    request: ChatThreadUpdateRequest,
    user: UserResponse = Depends(get_current_user),
    service: ChatThreadService = Depends(get_chat_session),
):
    """修改当前用户的会话标题。"""
    thread = await service.rename(thread_id, user.id, request.title)
    if thread is None:
        raise HTTPException(status_code=404, detail="会话不存在")
    return updated(thread)


@router.delete("/{thread_id}", response_model=ApiResponse[None])
async def delete_chat_thread(
    thread_id: UUID,
    user: UserResponse = Depends(get_current_user),
    service: ChatThreadService = Depends(get_chat_session),
):
    """删除当前用户的会话，成功时返回统一包装响应。"""
    if not await service.delete(thread_id, user.id):
        raise HTTPException(status_code=404, detail="会话不存在")
    return deleted()
