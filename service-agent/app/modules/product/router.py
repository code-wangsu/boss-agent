from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.infra.database import get_session
from app.modules.product.schemas import ProductPageResponse
from app.modules.product.service import ProductService

router = APIRouter(prefix="/api/v1/products", tags=["产品管理"])


async def get_product(session: AsyncSession = Depends(get_session)) -> ProductService:
    return ProductService(session)


@router.get(path="", response_model=ProductPageResponse)
async def get_list_products(
    category: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: ProductService = Depends(get_product),
):
    items, total = await service.list_products(category, page=page, page_size=page_size)
    return {"items": items, "total": total, "page": page, "page_size": page_size}
