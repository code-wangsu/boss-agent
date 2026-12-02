from sqlalchemy import Select, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import paginate
from app.modules.product.models import Product


class ProductRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    @paginate
    def query_by_category(self, category: str | None) -> Select[tuple[Product]]:
        stmt = select(Product).where(Product.status == "active")
        if category is not None:
            stmt = stmt.where(Product.category == category)
        return stmt.order_by(Product.id)
