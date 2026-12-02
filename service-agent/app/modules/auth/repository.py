from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.dialects.mysql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth.models import RevokedToken, User


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def find_by_username(self, username: str) -> User | None:
        stmt = select(User).where(User.username == username)
        return await self.session.scalar(stmt)

    async def find_active_by_email(self, email: str) -> User | None:
        stmt = select(User).where(User.email == email, User.status == "active")
        return await self.session.scalar(stmt)

    async def find_active_by_id(self, user_id: int, *, lock: bool = False) -> User | None:
        stmt = select(User).where(User.id == user_id, User.status == "active")
        if lock:
            stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def add_user(self, user: User) -> None:
        self.session.add(user)
        await self.session.flush()

    async def is_revoked(self, jti: str) -> bool:
        return await self.session.get(RevokedToken, jti) is not None

    async def revoke(self, jti: str, expires_at: datetime, now: datetime) -> None:
        await self.session.execute(delete(RevokedToken).where(RevokedToken.expires_at <= now))
        stmt = insert(RevokedToken).values(jti=jti, expires_at=expires_at)
        await self.session.execute(stmt.on_duplicate_key_update(jti=stmt.inserted.jti))
