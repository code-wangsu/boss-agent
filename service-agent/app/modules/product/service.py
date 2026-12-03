from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.product.models import Product
from app.modules.product.repository import ProductRepository
from app.modules.product.schemas import ProductCreateRequest, ProductUpdateRequest


class ProductService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repository = ProductRepository(session)

    async def list_products(
        self,
        category: str | None = None,
        *,
        keyword: str | None = None,
        status: str | None = None,
        include_inactive: bool = False,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Product], int]:
        return await self.repository.query_products(
            category,
            keyword=keyword,
            status=status,
            include_inactive=include_inactive,
            page=page,
            page_size=page_size,
        )

    async def get_product(self, product_id: int) -> Product | None:
        return await self.repository.find_by_id(product_id)

    async def create_product(self, payload: ProductCreateRequest) -> Product:
        product = Product(**payload.model_dump())
        try:
            await self.repository.create(product)
            await self.session.flush()
            await self.session.refresh(product)
            await self.session.commit()
        except Exception:
            await self.session.rollback()
            raise
        return product

    async def update_product(
        self, product_id: int, payload: ProductUpdateRequest
    ) -> Product | None:
        updates = payload.model_dump(exclude_unset=True)
        try:
            product = await self.repository.find_by_id(product_id, for_update=True)
            if product is None:
                return None

            next_min = updates.get("min_premium", product.min_premium)
            next_max = updates.get("max_premium", product.max_premium)
            if next_min is not None and next_max is not None and next_max < next_min:
                raise HTTPException(status_code=422, detail="最高保费不能小于最低保费")

            for field, value in updates.items():
                setattr(product, field, value)

            await self.session.flush()
            await self.session.refresh(product)
            await self.session.commit()
            return product
        except Exception:
            await self.session.rollback()
            raise

    async def delete_product(self, product_id: int) -> bool:
        try:
            product = await self.repository.find_by_id(product_id, for_update=True)
            if product is None:
                return False
            await self.repository.delete(product)
            await self.session.commit()
            return True
        except Exception:
            await self.session.rollback()
            raise
