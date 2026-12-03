from sqlalchemy import Select, delete, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import paginate
from app.modules.dic.models import DictItem, DictType


class DicRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_types(
        self, *, keyword: str | None = None, status: str | None = None
    ) -> list[DictType]:
        stmt = select(DictType)
        if status and status.strip():
            stmt = stmt.where(DictType.status == status.strip())
        if keyword and keyword.strip():
            kw = keyword.strip()
            stmt = stmt.where(
                or_(DictType.code.contains(kw), DictType.name.contains(kw))
            )
        stmt = stmt.order_by(DictType.id)
        return list((await self.session.scalars(stmt)).all())

    async def find_type_by_id(
        self, type_id: int, *, for_update: bool = False
    ) -> DictType | None:
        stmt = select(DictType).where(DictType.id == type_id)
        if for_update:
            stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def find_type_by_code(self, code: str) -> DictType | None:
        stmt = select(DictType).where(DictType.code == code)
        return await self.session.scalar(stmt)

    async def create_type(self, dict_type: DictType) -> DictType:
        self.session.add(dict_type)
        return dict_type

    async def delete_type(self, dict_type: DictType) -> None:
        await self.session.execute(
            delete(DictItem).where(DictItem.dict_code == dict_type.code)
        )
        await self.session.delete(dict_type)

    @paginate
    def query_items(
        self,
        *,
        dict_code: str | None = None,
        keyword: str | None = None,
        status: str | None = None,
    ) -> Select[tuple[DictItem]]:
        stmt = select(DictItem)
        if dict_code and dict_code.strip():
            stmt = stmt.where(DictItem.dict_code == dict_code.strip())
        if status and status.strip():
            stmt = stmt.where(DictItem.status == status.strip())
        if keyword and keyword.strip():
            kw = keyword.strip()
            stmt = stmt.where(
                or_(
                    DictItem.label.contains(kw),
                    DictItem.value.contains(kw),
                    DictItem.remark.contains(kw),
                )
            )
        return stmt.order_by(DictItem.sort, DictItem.id)

    async def list_enabled_items(self, dict_code: str) -> list[DictItem]:
        stmt = (
            select(DictItem)
            .where(DictItem.dict_code == dict_code, DictItem.status == "enabled")
            .order_by(DictItem.sort, DictItem.id)
        )
        return list((await self.session.scalars(stmt)).all())

    async def find_item_by_id(
        self, item_id: int, *, for_update: bool = False
    ) -> DictItem | None:
        stmt = select(DictItem).where(DictItem.id == item_id)
        if for_update:
            stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def find_item_by_code_value(
        self, dict_code: str, value: str
    ) -> DictItem | None:
        stmt = select(DictItem).where(
            DictItem.dict_code == dict_code, DictItem.value == value
        )
        return await self.session.scalar(stmt)

    async def create_item(self, item: DictItem) -> DictItem:
        self.session.add(item)
        return item

    async def delete_item(self, item: DictItem) -> None:
        await self.session.delete(item)
