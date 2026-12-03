from fastapi import APIRouter, BackgroundTasks, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas import ApiResponse, created, ok, updated
from app.infra.database import get_session
from app.modules.auth.schemas import (
    ChangePasswordRequest, LoginRequest, LoginResponse, PasswordResetConfirm,
    PasswordResetRequest, RegisterRequest, UserResponse,
)
from app.modules.auth.service import AuthService, unauthorized

router = APIRouter(prefix="/api/v1/auth", tags=["用户认证"])
bearer = HTTPBearer(auto_error=False)


def get_auth_service(session: AsyncSession = Depends(get_session)) -> AuthService:
    return AuthService(session)


@router.post("/login", response_model=ApiResponse[LoginResponse])
async def login(
    credentials: LoginRequest, service: AuthService = Depends(get_auth_service)
) -> ApiResponse[LoginResponse]:
    return ok(await service.login(credentials))


def require_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> str:
    if credentials is None:
        raise unauthorized("请先登录")
    return credentials.credentials


async def get_current_user(
    token: str = Depends(require_token),
    service: AuthService = Depends(get_auth_service),
) -> UserResponse:
    return await service.get_current_user(token)


@router.get("/me", response_model=ApiResponse[UserResponse])
async def me(user: UserResponse = Depends(get_current_user)) -> ApiResponse[UserResponse]:
    return ok(user)



@router.post("/register", response_model=ApiResponse[UserResponse])
async def register(
    request: RegisterRequest, service: AuthService = Depends(get_auth_service)
) -> ApiResponse[UserResponse]:
    return created(await service.register(request))


@router.post("/logout", response_model=ApiResponse[None])
async def logout(
    token: str = Depends(require_token), service: AuthService = Depends(get_auth_service)
) -> ApiResponse[None]:
    await service.logout(token)
    return ok()


@router.post("/change-password", response_model=ApiResponse[None])
async def change_password(
    request: ChangePasswordRequest,
    token: str = Depends(require_token),
    service: AuthService = Depends(get_auth_service),
) -> ApiResponse[None]:
    await service.change_password(
        token, request.current_password.get_secret_value(), request.new_password.get_secret_value()
    )
    return updated()


@router.post("/request-password-reset", response_model=ApiResponse[dict[str, str]])
async def request_password_reset(
    request: PasswordResetRequest,
    background_tasks: BackgroundTasks,
    service: AuthService = Depends(get_auth_service),
) -> ApiResponse[dict[str, str]]:
    delivery = await service.prepare_password_reset(str(request.email))
    if delivery is not None:
        background_tasks.add_task(AuthService.deliver_password_reset, *delivery)
    return ok({"message": "如果邮箱关联有效账户，重置凭证将发送到该邮箱"})


@router.post("/reset-password", response_model=ApiResponse[None])
async def reset_password(
    request: PasswordResetConfirm, service: AuthService = Depends(get_auth_service)
) -> ApiResponse[None]:
    await service.reset_password(request.token.get_secret_value(), request.new_password.get_secret_value())
    return updated()
