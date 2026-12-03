from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas import ApiResponse, created, deleted, ok, updated
from app.infra.database import get_session
from app.modules.dic.schemas import (
    DictItemCreateRequest,
    DictItemPageResponse,
    DictItemResponse,
    DictItemUpdateRequest,
    DictTypeCreateRequest,
    DictTypeResponse,
    DictTypeUpdateRequest,
)
from app.modules.dic.service import DicService

router = APIRouter(prefix="/api/v1/dic", tags=["字典管理"])


async def get_dic_service(
    session: AsyncSession = Depends(get_session),
) -> DicService:
    return DicService(session)


@router.get("/types", response_model=ApiResponse[list[DictTypeResponse]])
async def list_dict_types(
    keyword: str | None = None,
    status: str | None = None,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[list[DictTypeResponse]]:
    """查询字典分类列表。"""
    items = await service.list_types(keyword=keyword, status=status)
    return ok([DictTypeResponse.model_validate(item) for item in items])


@router.post("/types", response_model=ApiResponse[DictTypeResponse])
async def create_dict_type(
    payload: DictTypeCreateRequest,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[DictTypeResponse]:
    """新增字典分类。"""
    item = await service.create_type(payload)
    return created(DictTypeResponse.model_validate(item))


@router.put("/types/{type_id}", response_model=ApiResponse[DictTypeResponse])
async def update_dict_type(
    type_id: int,
    payload: DictTypeUpdateRequest,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[DictTypeResponse]:
    """修改字典分类。"""
    item = await service.update_type(type_id, payload)
    if item is None:
        raise HTTPException(status_code=404, detail="字典分类不存在")
    return updated(DictTypeResponse.model_validate(item))


@router.delete("/types/{type_id}", response_model=ApiResponse[None])
async def delete_dict_type(
    type_id: int,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[None]:
    """删除字典分类及其下属字典项。"""
    if not await service.delete_type(type_id):
        raise HTTPException(status_code=404, detail="字典分类不存在")
    return deleted()


@router.get("/items", response_model=ApiResponse[DictItemPageResponse])
async def list_dict_items(
    dict_code: str | None = None,
    keyword: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[DictItemPageResponse]:
    """分页查询字典项列表。"""
    items, total = await service.list_items(
        dict_code=dict_code,
        keyword=keyword,
        status=status,
        page=page,
        page_size=page_size,
    )
    return ok(
        DictItemPageResponse(
            items=[DictItemResponse.model_validate(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
        )
    )


@router.get("/data/{dict_code}", response_model=ApiResponse[list[DictItemResponse]])
async def get_dict_data(
    dict_code: str,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[list[DictItemResponse]]:
    """根据字典编码查询已启用的字典项（供业务下拉选择消费）。"""
    items = await service.list_enabled_items(dict_code)
    return ok([DictItemResponse.model_validate(item) for item in items])


@router.post("/items", response_model=ApiResponse[DictItemResponse])
async def create_dict_item(
    payload: DictItemCreateRequest,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[DictItemResponse]:
    """新增字典项。"""
    item = await service.create_item(payload)
    return created(DictItemResponse.model_validate(item))


@router.put("/items/{item_id}", response_model=ApiResponse[DictItemResponse])
async def update_dict_item(
    item_id: int,
    payload: DictItemUpdateRequest,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[DictItemResponse]:
    """修改字典项。"""
    item = await service.update_item(item_id, payload)
    if item is None:
        raise HTTPException(status_code=404, detail="字典项不存在")
    return updated(DictItemResponse.model_validate(item))


@router.patch("/items/{item_id}", response_model=ApiResponse[DictItemResponse])
async def patch_dict_item(
    item_id: int,
    payload: DictItemUpdateRequest,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[DictItemResponse]:
    """局部修改字典项。"""
    item = await service.update_item(item_id, payload)
    if item is None:
        raise HTTPException(status_code=404, detail="字典项不存在")
    return updated(DictItemResponse.model_validate(item))


@router.delete("/items/{item_id}", response_model=ApiResponse[None])
async def delete_dict_item(
    item_id: int,
    service: DicService = Depends(get_dic_service),
) -> ApiResponse[None]:
    """删除字典项。"""
    if not await service.delete_item(item_id):
        raise HTTPException(status_code=404, detail="字典项不存在")
    return deleted()
