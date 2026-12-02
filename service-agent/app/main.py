import uvicorn
from fastapi import FastAPI

from app.core.config import settings
from app.core.logging import configure_logging, get_logger

# 日志配置
configure_logging(settings.logging.level)

# 获取日志记录器
logger = get_logger(__name__)

# 初始化FastApi
app = FastAPI(
    title=settings.app.name,
    debug=settings.app.debug,
)


from app.modules.product.router import router as product_router
from app.modules.auth.router import router as auth_router
app.include_router(product_router)
app.include_router(auth_router)

# 健康检查
@app.get("/health", summary="健康检测接口")
async def health() -> dict[str, str]:
    logger.info("健康检测接口正常")
    return {"status": "ok"}

if __name__ == '__main__':
    import sys
    uvicorn.run(
        "app.main:app",
        host=settings.app.host,
        port=settings.app.port,
        reload=False,
    )
