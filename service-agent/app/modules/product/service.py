from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.product.models import Product
from app.modules.product.repository import ProductRepository


class ProductService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repository = ProductRepository(session)

    async def list_products(
        self, category: str | None = None, *, page: int = 1, page_size: int = 20
    ) -> tuple[list[Product], int]:
        return await self.repository.query_by_category(category, page=page, page_size=page_size)
