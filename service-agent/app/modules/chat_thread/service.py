from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.chat_thread.models import ChatThread
from app.modules.chat_thread.repository import ChatThreadRepository


class ChatThreadService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.repository = ChatThreadRepository(session)

    # 新增
    async def add(self, title: str, user_id: int) -> ChatThread:
        chat_thread = ChatThread(user_id=user_id, title=title)
        try:
            await self.repository.create_chat_thread(chat_thread)
            await self.session.flush()
            await self.session.refresh(chat_thread)
            await self.session.commit()
        except Exception:
            await self.session.rollback()
            raise
        return chat_thread


    async def list_by_user(self, user_id: int) -> list[ChatThread]:
        """查询个人会话列表，读操作无需提交事务。"""
        return await self.repository.list_by_user(user_id)

    async def get(self, thread_id: UUID, user_id: int) -> ChatThread | None:
        """读取当前用户的单个会话。"""
        return await self.repository.find_by_user(thread_id, user_id)

    async def rename(self, thread_id: UUID, user_id: int, title: str) -> ChatThread | None:
        """更新标题并读回数据库生成的时间字段。"""
        try:
            thread = await self.repository.find_by_user(thread_id, user_id, for_update=True)
            if thread is None:
                return None
            thread.title = title
            await self.session.flush()
            await self.session.refresh(thread)
            await self.session.commit()
            return thread
        except Exception:
            await self.session.rollback()
            raise

    async def delete(self, thread_id: UUID, user_id: int) -> bool:
        """删除当前用户的会话，失败时回滚未提交的修改。"""
        try:
            thread = await self.repository.find_by_user(thread_id, user_id, for_update=True)
            if thread is None:
                return False
            await self.repository.delete(thread)
            await self.session.commit()
            return True
        except Exception:
            await self.session.rollback()
            raise
