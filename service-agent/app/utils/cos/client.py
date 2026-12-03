from __future__ import annotations

import asyncio
from pathlib import PurePosixPath
from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import uuid4

from qcloud_cos import CosConfig, CosS3Client
from qcloud_cos.cos_exception import CosClientError, CosServiceError

from app.core.config import settings
from app.core.logging import get_logger
from app.utils.cos.exceptions import CosConfigError, CosUploadError

logger = get_logger(__name__)


@dataclass(frozen=True, slots=True)
class CosUploadResult:
    """COS 上传成功后的返回结果。"""

    key: str
    url: str
    etag: str
    bucket: str
    region: str
    size: int
    filename: str
    content_type: str | None = None


class CosStorageClient:
    """
    腾讯云 COS 文件上传工具封装。
    统一读取 .env 中的密钥、地域与存储桶配置，提供同步/异步字节上传与 URL 生成能力。
    """

    def __init__(
        self,
        *,
        secret_id: str,
        secret_key: str,
        region: str,
        bucket: str,
        scheme: str = "https",
        token: str | None = None,
        prefix: str = "products",
        public_base_url: str = "",
        sdk_client: CosS3Client | None = None,
    ) -> None:
        self.secret_id = secret_id.strip()
        self.secret_key = secret_key.strip()
        self.region = region.strip()
        self.bucket = bucket.strip()
        self.scheme = (scheme or "https").strip().lower()
        self.token = token.strip() if isinstance(token, str) and token.strip() else None
        self.prefix = prefix.strip().strip("/")
        self.public_base_url = public_base_url.strip().rstrip("/")
        self._sdk_client = sdk_client

    @classmethod
    def from_settings(cls) -> "CosStorageClient":
        """从全局 settings.cos 构建客户端。"""
        cos = settings.cos
        return cls(
            secret_id=cos.secret_id,
            secret_key=cos.secret_key,
            region=cos.region,
            bucket=cos.bucket,
            scheme=cos.scheme,
            token=cos.token,
            prefix=cos.prefix,
            public_base_url=cos.public_base_url,
        )

    def validate_config(self) -> None:
        """校验必需的 COS 配置项，缺失时给出明确的 .env 变量提示。"""
        missing: list[str] = []
        if not self.secret_id:
            missing.append("COS_SECRET_ID")
        if not self.secret_key:
            missing.append("COS_SECRET_KEY")
        if not self.region:
            missing.append("COS_REGION")
        if not self.bucket:
            missing.append("COS_BUCKET")
        if missing:
            raise CosConfigError(
                f"腾讯云 COS 配置缺失，请在 service-agent/.env 中配置: {', '.join(missing)}"
            )

    def get_sdk_client(self) -> CosS3Client:
        """惰性初始化底层 CosS3Client。"""
        self.validate_config()
        if self._sdk_client is None:
            config = CosConfig(
                Region=self.region,
                SecretId=self.secret_id,
                SecretKey=self.secret_key,
                Token=self.token,
                Scheme=self.scheme,
            )
            self._sdk_client = CosS3Client(config)
        return self._sdk_client

    def build_object_key(self, filename: str, *, folder: str | None = None) -> str:
        """生成按目录与日期分层的唯一对象键，保留原文件扩展名。"""
        clean_name = PurePosixPath(filename.replace("\\", "/")).name or "file"
        suffix = PurePosixPath(clean_name).suffix.lower()
        date_dir = datetime.now(timezone.utc).strftime("%Y%m%d")
        segments = [
            seg
            for seg in [
                self.prefix,
                (folder or "").strip().strip("/"),
                date_dir,
                f"{uuid4().hex[:16]}{suffix}",
            ]
            if seg
        ]
        return "/".join(segments)

    def build_public_url(self, object_key: str) -> str:
        """根据自定义域名或 COS 默认访问域名拼接文件 URL。"""
        normalized_key = object_key.lstrip("/")
        if self.public_base_url:
            return f"{self.public_base_url}/{normalized_key}"
        return f"{self.scheme}://{self.bucket}.cos.{self.region}.myqcloud.com/{normalized_key}"

    def upload_bytes(
        self,
        data: bytes,
        filename: str,
        *,
        content_type: str | None = None,
        folder: str | None = None,
        object_key: str | None = None,
    ) -> CosUploadResult:
        """同步上传内存字节流到 COS。"""
        if not data:
            raise CosUploadError("上传文件内容不能为空")

        client = self.get_sdk_client()
        key = object_key.lstrip("/") if object_key else self.build_object_key(filename, folder=folder)

        kwargs: dict[str, object] = {
            "Bucket": self.bucket,
            "Body": data,
            "Key": key,
        }
        if PurePosixPath(filename).suffix.lower() in {".js", ".md", ".markdown"}:
            # 代码与 Markdown 通过 COS 链接访问时以附件形式下载。
            content_type = "application/octet-stream"
            kwargs["ContentDisposition"] = "attachment"
        if content_type:
            kwargs["ContentType"] = content_type

        try:
            response = client.put_object(**kwargs)
        except (CosClientError, CosServiceError) as exc:
            logger.exception("COS 上传失败: key=%s", key, exc_info=exc)
            raise CosUploadError(f"COS 上传失败: {exc}") from exc

        etag = str(response.get("ETag", "")).strip('"')
        url = self.build_public_url(key)
        return CosUploadResult(
            key=key,
            url=url,
            etag=etag,
            bucket=self.bucket,
            region=self.region,
            size=len(data),
            filename=filename,
            content_type=content_type,
        )

    async def async_upload_bytes(
        self,
        data: bytes,
        filename: str,
        *,
        content_type: str | None = None,
        folder: str | None = None,
        object_key: str | None = None,
    ) -> CosUploadResult:
        """异步封装上传方法，避免阻塞 FastAPI 事件循环。"""
        return await asyncio.to_thread(
            self.upload_bytes,
            data,
            filename,
            content_type=content_type,
            folder=folder,
            object_key=object_key,
        )

    def delete_object(self, object_key: str) -> None:
        """删除指定对象。"""
        client = self.get_sdk_client()
        key = object_key.lstrip("/")
        try:
            client.delete_object(Bucket=self.bucket, Key=key)
        except (CosClientError, CosServiceError) as exc:
            logger.exception("COS 删除失败: key=%s", key, exc_info=exc)
            raise CosUploadError(f"COS 删除失败: {exc}") from exc

    async def async_delete_object(self, object_key: str) -> None:
        """异步删除 COS 对象。"""
        await asyncio.to_thread(self.delete_object, object_key)

    def get_object_bytes(self, object_key: str) -> bytes:
        """从 COS 下载对象字节内容。"""
        client = self.get_sdk_client()
        key = object_key.lstrip("/")
        try:
            response = client.get_object(Bucket=self.bucket, Key=key)
            body = response["Body"].get_raw_stream()
            try:
                return body.read()
            finally:
                body.close()
        except (CosClientError, CosServiceError, KeyError) as exc:
            logger.exception("COS 下载失败: key=%s", key, exc_info=exc)
            raise CosUploadError(f"COS 下载失败: {exc}") from exc

    async def async_get_object_bytes(self, object_key: str) -> bytes:
        """异步从 COS 下载对象字节内容。"""
        return await asyncio.to_thread(self.get_object_bytes, object_key)
