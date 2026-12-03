from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas import ApiResponse, created, deleted, ok, updated
from app.infra.database import get_session
from app.modules.product.schemas import (
    ProductCreateRequest,
    ProductPageResponse,
    ProductResponse,
    ProductUpdateRequest,
)
from app.modules.product.service import ProductService

router = APIRouter(prefix="/api/v1/products", tags=["产品管理"])


async def get_product(
    session: AsyncSession = Depends(get_session),
) -> ProductService:
    return ProductService(session)


@router.get(path="", response_model=ApiResponse[ProductPageResponse])
async def get_list_products(
    category: str | None = None,
    keyword: str | None = None,
    status: str | None = None,
    include_inactive: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: ProductService = Depends(get_product),
):
    """分页查询保险产品列表，默认只返回上架产品，管理端可传 include_inactive=true 查看全部。"""
    items, total = await service.list_products(
        category,
        keyword=keyword,
        status=status,
        include_inactive=include_inactive,
        page=page,
        page_size=page_size,
    )
    return ok({"items": items, "total": total, "page": page, "page_size": page_size})


@router.get(path="/{product_id}", response_model=ApiResponse[ProductResponse])
async def get_product_detail(
    product_id: int,
    service: ProductService = Depends(get_product),
):
    """查询单个保险产品详情。"""
    product = await service.get_product(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="产品不存在")
    return ok(product)


@router.post(path="", response_model=ApiResponse[ProductResponse])
async def create_product(
    payload: ProductCreateRequest,
    service: ProductService = Depends(get_product),
):
    """新增保险产品。"""
    product = await service.create_product(payload)
    return created(product)


@router.put(path="/{product_id}", response_model=ApiResponse[ProductResponse])
async def update_product(
    product_id: int,
    payload: ProductUpdateRequest,
    service: ProductService = Depends(get_product),
):
    """全量或部分更新保险产品。"""
    product = await service.update_product(product_id, payload)
    if product is None:
        raise HTTPException(status_code=404, detail="产品不存在")
    return updated(product)


@router.patch(path="/{product_id}", response_model=ApiResponse[ProductResponse])
async def patch_product(
    product_id: int,
    payload: ProductUpdateRequest,
    service: ProductService = Depends(get_product),
):
    """局部更新保险产品（如快速切换上下架状态）。"""
    product = await service.update_product(product_id, payload)
    if product is None:
        raise HTTPException(status_code=404, detail="产品不存在")
    return updated(product)


@router.delete(path="/{product_id}", response_model=ApiResponse[None])
async def delete_product(
    product_id: int,
    service: ProductService = Depends(get_product),
):
    """删除保险产品。"""
    if not await service.delete_product(product_id):
        raise HTTPException(status_code=404, detail="产品不存在")
    return deleted()
