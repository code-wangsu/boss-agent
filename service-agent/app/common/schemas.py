from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """统一接口响应包装模型。"""

    model_config = ConfigDict(from_attributes=True)

    successful: bool = True
    code: str = "200"
    message: str = "请求成功"
    data: T | None = None


def ok(
    data: T | None = None,
    message: str = "请求成功",
    code: str = "200",
) -> ApiResponse[T]:
    """构造通用成功响应。"""
    return ApiResponse(successful=True, code=code, message=message, data=data)


def created(
    data: T | None = None,
    message: str = "新增成功",
    code: str = "200",
) -> ApiResponse[T]:
    """构造新增成功响应。"""
    return ApiResponse(successful=True, code=code, message=message, data=data)


def updated(
    data: T | None = None,
    message: str = "修改成功",
    code: str = "200",
) -> ApiResponse[T]:
    """构造修改成功响应。"""
    return ApiResponse(successful=True, code=code, message=message, data=data)


def deleted(
    message: str = "删除成功",
    code: str = "200",
) -> ApiResponse[None]:
    """构造删除成功响应。"""
    return ApiResponse(successful=True, code=code, message=message, data=None)
