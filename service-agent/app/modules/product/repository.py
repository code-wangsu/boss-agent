from sqlalchemy import Select, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import paginate
from app.modules.product.models import Product


class ProductRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    @paginate
    def query_products(
        self,
        category: str | None = None,
        *,
        keyword: str | None = None,
        status: str | None = None,
        include_inactive: bool = False,
    ) -> Select[tuple[Product]]:
        stmt = select(Product)
        if status:
            stmt = stmt.where(Product.status == status)
        elif not include_inactive:
            stmt = stmt.where(Product.status == "active")

        if category:
            stmt = stmt.where(Product.category == category)

        if keyword and keyword.strip():
            kw = keyword.strip()
            stmt = stmt.where(
                or_(
                    Product.name.contains(kw),
                    Product.insurer.contains(kw),
                    Product.clause_name.contains(kw),
                )
            )

        return stmt.order_by(Product.id)

    async def find_by_id(
        self, product_id: int, *, for_update: bool = False
    ) -> Product | None:
        stmt = select(Product).where(Product.id == product_id)
        if for_update:
            stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def create(self, product: Product) -> Product:
        self.session.add(product)
        return product

    async def delete(self, product: Product) -> None:
        await self.session.delete(product)
