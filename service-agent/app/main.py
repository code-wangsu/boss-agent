from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.common.schemas import ApiResponse, ok
from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.infra.database import check_database, close_database
from app.infra.redis_sessions import check_redis_sessions, close_redis_sessions

# 日志配置
configure_logging(settings.logging.level)

# 获取日志记录器
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        await check_database()
    except Exception as exc:
        logger.warning("启动时数据库预连接失败，将在请求时重试: %s", exc)
    try:
        await check_redis_sessions()
        yield
    finally:
        try:
            await close_redis_sessions()
        finally:
            await close_database()


# 初始化FastApi
app = FastAPI(
    title=settings.app.name,
    debug=settings.app.debug,
    lifespan=lifespan,
)


from app.modules.product.router import router as product_router
from app.modules.auth.router import router as auth_router
from app.modules.chat_thread.router import router as chat_thread_router
from app.modules.file.router import router as file_router
from app.modules.dic.router import router as dic_router
from app.modules.user.router import router as user_router

app.include_router(product_router)
app.include_router(auth_router)
app.include_router(chat_thread_router)
app.include_router(file_router)
app.include_router(dic_router)
app.include_router(user_router)

# 健康检查
@app.get(
    "/health",
    summary="健康检测接口",
    response_model=ApiResponse[dict[str, str]],
)
async def health() -> ApiResponse[dict[str, str]]:
    logger.info("健康检测接口正常")
    return ok({"status": "ok"})


def _error_response(
    status_code: int,
    message: str,
    *,
    headers: dict[str, str] | None = None,
    extra: dict[str, object] | None = None,
) -> JSONResponse:
    content = ApiResponse[None](
        successful=False,
        code=str(status_code),
        message=message,
        data=None,
    ).model_dump()
    if extra:
        content.update(extra)
    return JSONResponse(status_code=status_code, headers=headers, content=content)


@app.exception_handler(StarletteHTTPException)
async def handle_http_exception(_request: Request, exc: StarletteHTTPException) -> JSONResponse:
    message = exc.detail if isinstance(exc.detail, str) else "请求失败"
    return _error_response(exc.status_code, message, headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return _error_response(
        422,
        "请求参数校验失败",
        extra={"detail": jsonable_encoder(exc.errors())},
    )


@app.exception_handler(OperationalError)
async def handle_db_operational_error(
    request: Request, exc: OperationalError
) -> JSONResponse:
    logger.warning("Database connection error on %s: %s", request.url.path, exc)
    return _error_response(503, "数据库连接暂时中断，请稍后重试")


@app.exception_handler(Exception)
async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s", request.url.path, exc_info=exc)
    return _error_response(500, "服务器内部错误")

if __name__ == '__main__':
    import sys
    uvicorn.run(
        "app.main:app",
        host=settings.app.host,
        port=settings.app.port,
        reload=False,
    )
