from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.modules.auth.models import User
from app.modules.auth.service import hash_password
from app.modules.user.repository import UserAdminRepository
from app.modules.user.schemas import UserCreateRequest, UserUpdateRequest


class UserAdminService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repository = UserAdminRepository(session)

    async def list_users(
        self,
        *,
        keyword: str | None = None,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[User], int]:
        return await self.repository.query_users(
            keyword=keyword,
            status=status,
            page=page,
            page_size=page_size,
        )

    async def get_user(self, user_id: int) -> User | None:
        return await self.repository.find_by_id(user_id)

    async def create_user(self, payload: UserCreateRequest) -> User:
        password_hash = await run_in_threadpool(
            hash_password, payload.password.get_secret_value()
        )
        user = User(
            username=payload.username,
            email=str(payload.email),
            display_name=payload.display_name,
            password_hash=password_hash,
            status=payload.status,
        )
        try:
            await self.repository.create(user)
            await self.session.flush()
            await self.session.refresh(user)
            await self.session.commit()
            return user
        except IntegrityError as exc:
            await self.session.rollback()
            if getattr(exc.orig, "args", (None,))[0] == 1062:
                raise HTTPException(status_code=409, detail="用户名或邮箱已存在") from None
            raise
        except Exception:
            await self.session.rollback()
            raise

    async def update_user(
        self, user_id: int, payload: UserUpdateRequest
    ) -> User | None:
        updates = payload.model_dump(exclude_unset=True)
        raw_password = updates.pop("password", None)
        try:
            user = await self.repository.find_by_id(user_id, for_update=True)
            if user is None:
                return None

            if raw_password is not None:
                user.password_hash = await run_in_threadpool(
                    hash_password, raw_password.get_secret_value()
                )

            if "email" in updates and updates["email"] is not None:
                updates["email"] = str(updates["email"])

            for field, value in updates.items():
                setattr(user, field, value)

            await self.session.flush()
            await self.session.refresh(user)
            await self.session.commit()
            return user
        except IntegrityError as exc:
            await self.session.rollback()
            if getattr(exc.orig, "args", (None,))[0] == 1062:
                raise HTTPException(status_code=409, detail="用户名或邮箱已存在") from None
            raise
        except Exception:
            await self.session.rollback()
            raise

    async def delete_user(self, user_id: int) -> bool:
        try:
            user = await self.repository.find_by_id(user_id, for_update=True)
            if user is None:
                return False
            await self.repository.delete(user)
            await self.session.commit()
            return True
        except Exception:
            await self.session.rollback()
            raise
