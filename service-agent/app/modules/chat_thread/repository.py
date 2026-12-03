from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.chat_thread.models import ChatThread


class ChatThreadRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    # 新增
    async def create_chat_thread(self, chat_thread: ChatThread) -> ChatThread:
        self.session.add(chat_thread)
        return chat_thread


    async def list_by_user(self, user_id: int) -> list[ChatThread]:
        """查询当前用户的会话，最近更新的排在前面。"""
        stmt = (
            select(ChatThread)
            .where(ChatThread.user_id == user_id)
            .order_by(ChatThread.updated_at.desc(), ChatThread.id.desc())
        )
        return list((await self.session.scalars(stmt)).all())


    async def find_by_user(
        self, thread_id: UUID, user_id: int, *, for_update: bool = False
    ) -> ChatThread | None:
        """同时按会话 ID 和用户 ID 查询，避免访问其他用户的会话。"""
        stmt = select(ChatThread).where(
            ChatThread.id == thread_id, ChatThread.user_id == user_id
        )
        if for_update:
            # 编辑或删除时锁定记录，直到事务提交或回滚。
            stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def delete(self, chat_thread: ChatThread) -> None:
        """标记删除，由 service 提交事务。"""
        await self.session.delete(chat_thread)
