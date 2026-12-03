from sqlalchemy import Select, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import paginate
from app.modules.auth.models import User


class UserAdminRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    @paginate
    def query_users(
        self,
        *,
        keyword: str | None = None,
        status: str | None = None,
    ) -> Select[tuple[User]]:
        stmt = select(User)
        if status and status.strip():
            stmt = stmt.where(User.status == status.strip())
        if keyword and keyword.strip():
            kw = keyword.strip()
            stmt = stmt.where(
                or_(
                    User.username.contains(kw),
                    User.email.contains(kw),
                    User.display_name.contains(kw),
                )
            )
        return stmt.order_by(User.id.desc())

    async def find_by_id(
        self, user_id: int, *, for_update: bool = False
    ) -> User | None:
        stmt = select(User).where(User.id == user_id)
        if for_update:
            stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def create(self, user: User) -> User:
        self.session.add(user)
        return user

    async def delete(self, user: User) -> None:
        await self.session.delete(user)
