from app.utils.cos.client import CosStorageClient, CosUploadResult
from app.utils.cos.exceptions import CosConfigError, CosError, CosUploadError


def get_cos_client() -> CosStorageClient:
    """获取基于当前配置创建的 COS 上传工具实例。"""
    return CosStorageClient.from_settings()


__all__ = [
    "CosConfigError",
    "CosError",
    "CosStorageClient",
    "CosUploadError",
    "CosUploadResult",
    "get_cos_client",
]
