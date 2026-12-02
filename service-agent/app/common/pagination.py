from collections.abc import Awaitable, Callable
from functools import wraps
from typing import Any, Protocol, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession


class _HasSession(Protocol):
    session: AsyncSession


_Item = TypeVar("_Item")


def paginate(
    build_query: Callable[..., Select[tuple[_Item]]],
) -> Callable[..., Awaitable[tuple[list[_Item], int]]]:
    """分页执行仓库方法构建的、按稳定顺序排列的单列或单实体查询。"""

    @wraps(build_query)
    async def wrapper(
        repository: _HasSession,
        *args: Any,
        page: int = 1,
        page_size: int = 20,
        **kwargs: Any,
    ) -> tuple[list[_Item], int]:
        if page < 1 or page_size < 1:
            raise ValueError("page and page_size must be positive")

        stmt = build_query(repository, *args, **kwargs)
        count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
        total = await repository.session.scalar(count_stmt)

        paged_stmt = stmt.offset((page - 1) * page_size).limit(page_size)
        result = await repository.session.scalars(paged_stmt)
        return list(result.all()), total or 0

    return wrapper
