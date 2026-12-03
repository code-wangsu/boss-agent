from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas import ApiResponse, created, deleted, ok, updated
from app.infra.database import get_session
from app.modules.user.schemas import (
    UserAdminResponse,
    UserCreateRequest,
    UserPageResponse,
    UserUpdateRequest,
)
from app.modules.user.service import UserAdminService

router = APIRouter(prefix="/api/v1/users", tags=["用户管理"])


async def get_user_service(
    session: AsyncSession = Depends(get_session),
) -> UserAdminService:
    return UserAdminService(session)


@router.get("", response_model=ApiResponse[UserPageResponse])
async def list_users(
    keyword: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: UserAdminService = Depends(get_user_service),
) -> ApiResponse[UserPageResponse]:
    """分页查询用户列表。"""
    items, total = await service.list_users(
        keyword=keyword,
        status=status,
        page=page,
        page_size=page_size,
    )
    return ok(
        UserPageResponse(
            items=[UserAdminResponse.model_validate(item) for item in items],
            total=total,
            page=page,
            page_size=page_size,
        )
    )


@router.get("/{user_id}", response_model=ApiResponse[UserAdminResponse])
async def get_user_detail(
    user_id: int,
    service: UserAdminService = Depends(get_user_service),
) -> ApiResponse[UserAdminResponse]:
    """查询单个用户详情。"""
    user = await service.get_user(user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    return ok(UserAdminResponse.model_validate(user))


@router.post("", response_model=ApiResponse[UserAdminResponse])
async def create_user(
    payload: UserCreateRequest,
    service: UserAdminService = Depends(get_user_service),
) -> ApiResponse[UserAdminResponse]:
    """新增用户。"""
    user = await service.create_user(payload)
    return created(UserAdminResponse.model_validate(user))


@router.put("/{user_id}", response_model=ApiResponse[UserAdminResponse])
async def update_user(
    user_id: int,
    payload: UserUpdateRequest,
    service: UserAdminService = Depends(get_user_service),
) -> ApiResponse[UserAdminResponse]:
    """修改用户信息。"""
    user = await service.update_user(user_id, payload)
    if user is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    return updated(UserAdminResponse.model_validate(user))


@router.patch("/{user_id}", response_model=ApiResponse[UserAdminResponse])
async def patch_user(
    user_id: int,
    payload: UserUpdateRequest,
    service: UserAdminService = Depends(get_user_service),
) -> ApiResponse[UserAdminResponse]:
    """局部修改用户（如启用/停用状态切换）。"""
    user = await service.update_user(user_id, payload)
    if user is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    return updated(UserAdminResponse.model_validate(user))


@router.delete("/{user_id}", response_model=ApiResponse[None])
async def delete_user(
    user_id: int,
    service: UserAdminService = Depends(get_user_service),
) -> ApiResponse[None]:
    """删除用户。"""
    if not await service.delete_user(user_id):
        raise HTTPException(status_code=404, detail="用户不存在")
    return deleted()
