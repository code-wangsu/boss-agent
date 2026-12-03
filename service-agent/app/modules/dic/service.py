from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.dic.models import DictItem, DictType
from app.modules.dic.repository import DicRepository
from app.modules.dic.schemas import (
    DictItemCreateRequest,
    DictItemUpdateRequest,
    DictTypeCreateRequest,
    DictTypeUpdateRequest,
)


class DicService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repository = DicRepository(session)

    async def list_types(
        self, *, keyword: str | None = None, status: str | None = None
    ) -> list[DictType]:
        return await self.repository.list_types(keyword=keyword, status=status)

    async def create_type(self, payload: DictTypeCreateRequest) -> DictType:
        existing = await self.repository.find_type_by_code(payload.code)
        if existing is not None:
            raise HTTPException(status_code=409, detail=f"字典编码 {payload.code} 已存在")
        dict_type = DictType(**payload.model_dump())
        try:
            await self.repository.create_type(dict_type)
            await self.session.flush()
            await self.session.refresh(dict_type)
            await self.session.commit()
            return dict_type
        except Exception:
            await self.session.rollback()
            raise

    async def update_type(
        self, type_id: int, payload: DictTypeUpdateRequest
    ) -> DictType | None:
        updates = payload.model_dump(exclude_unset=True)
        try:
            dict_type = await self.repository.find_type_by_id(type_id, for_update=True)
            if dict_type is None:
                return None
            for field, value in updates.items():
                setattr(dict_type, field, value)
            await self.session.flush()
            await self.session.refresh(dict_type)
            await self.session.commit()
            return dict_type
        except Exception:
            await self.session.rollback()
            raise

    async def delete_type(self, type_id: int) -> bool:
        try:
            dict_type = await self.repository.find_type_by_id(type_id, for_update=True)
            if dict_type is None:
                return False
            await self.repository.delete_type(dict_type)
            await self.session.commit()
            return True
        except Exception:
            await self.session.rollback()
            raise

    async def list_items(
        self,
        *,
        dict_code: str | None = None,
        keyword: str | None = None,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[DictItem], int]:
        return await self.repository.query_items(
            dict_code=dict_code,
            keyword=keyword,
            status=status,
            page=page,
            page_size=page_size,
        )

    async def list_enabled_items(self, dict_code: str) -> list[DictItem]:
        return await self.repository.list_enabled_items(dict_code)

    async def create_item(self, payload: DictItemCreateRequest) -> DictItem:
        parent = await self.repository.find_type_by_code(payload.dict_code)
        if parent is None:
            raise HTTPException(
                status_code=404, detail=f"字典分类 {payload.dict_code} 不存在"
            )
        duplicate = await self.repository.find_item_by_code_value(
            payload.dict_code, payload.value
        )
        if duplicate is not None:
            raise HTTPException(
                status_code=409,
                detail=f"字典 {payload.dict_code} 下已存在字典值 {payload.value}",
            )

        item = DictItem(**payload.model_dump())
        try:
            await self.repository.create_item(item)
            await self.session.flush()
            await self.session.refresh(item)
            await self.session.commit()
            return item
        except Exception:
            await self.session.rollback()
            raise

    async def update_item(
        self, item_id: int, payload: DictItemUpdateRequest
    ) -> DictItem | None:
        updates = payload.model_dump(exclude_unset=True)
        try:
            item = await self.repository.find_item_by_id(item_id, for_update=True)
            if item is None:
                return None

            next_value = updates.get("value")
            if next_value and next_value != item.value:
                duplicate = await self.repository.find_item_by_code_value(
                    item.dict_code, next_value
                )
                if duplicate is not None and duplicate.id != item.id:
                    raise HTTPException(
                        status_code=409,
                        detail=f"字典 {item.dict_code} 下已存在字典值 {next_value}",
                    )

            for field, value in updates.items():
                setattr(item, field, value)

            await self.session.flush()
            await self.session.refresh(item)
            await self.session.commit()
            return item
        except Exception:
            await self.session.rollback()
            raise

    async def delete_item(self, item_id: int) -> bool:
        try:
            item = await self.repository.find_item_by_id(item_id, for_update=True)
            if item is None:
                return False
            await self.repository.delete_item(item)
            await self.session.commit()
            return True
        except Exception:
            await self.session.rollback()
            raise
