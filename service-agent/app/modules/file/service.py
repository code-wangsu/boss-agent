from __future__ import annotations

import shutil
import tempfile
from pathlib import Path, PurePosixPath
from uuid import uuid4

from fastapi import BackgroundTasks, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger
from app.infra.database import AsyncSessionFactory
from app.modules.file.models import FileRecord
from app.modules.file.repository import FileRepository
from app.modules.file.schemas import (
    MAX_UPLOAD_BYTES,
    FileUpdateRequest,
    MultipartInitRequest,
)
from app.utils.cos import CosConfigError, CosStorageClient, CosUploadError

logger = get_logger(__name__)

ALLOWED_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".svg",
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".txt",
    ".csv",
    ".zip",
    ".md",
    ".markdown",
    ".js",
    ".ppt",
    ".pptx",
    ".mp4",
}

STAGING_ROOT = Path(tempfile.gettempdir()) / "service_agent_uploads"


def extract_safe_filename(raw_name: str | None) -> tuple[str, str]:
    clean_name = PurePosixPath((raw_name or "file").replace("\\", "/")).name or "file"
    suffix = PurePosixPath(clean_name).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"不支持的文件类型: {suffix}")
    file_type = suffix[1:].upper()
    return clean_name, file_type


def _chunk_dir(file_id: int) -> Path:
    return STAGING_ROOT / str(file_id)


def _chunk_path(file_id: int, chunk_index: int) -> Path:
    return _chunk_dir(file_id) / f"part_{chunk_index}"


class FileService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repository = FileRepository(session)

    async def list_files(
        self,
        *,
        keyword: str | None = None,
        file_type: str | None = None,
        module: str | None = None,
        upload_status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[FileRecord], int]:
        return await self.repository.query_files(
            keyword=keyword,
            file_type=file_type,
            module=module,
            upload_status=upload_status,
            page=page,
            page_size=page_size,
        )

    async def get_file(self, file_id: int) -> FileRecord | None:
        return await self.repository.find_by_id(file_id)

    async def get_batch_progress(self, ids: list[int]) -> list[FileRecord]:
        return await self.repository.list_by_ids(ids)

    async def init_multipart(self, payload: MultipartInitRequest) -> FileRecord:
        clean_name, file_type = extract_safe_filename(payload.file_name)
        if payload.file_size > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=400, detail="文件大小不能超过 20MB")

        try:
            if payload.file_hash:
                existing = await self.repository.find_resumable(
                    file_hash=payload.file_hash,
                    file_size=payload.file_size,
                    original_name=clean_name,
                )
                if existing is not None and existing.total_chunks == payload.total_chunks:
                    # 校验磁盘实际存在的分片，确保断点索引与分片文件一致
                    disk_indices = [
                        idx
                        for idx in range(existing.total_chunks)
                        if _chunk_path(existing.id, idx).is_file()
                    ]
                    existing.uploaded_chunk_indices = disk_indices
                    existing.uploaded_chunks = len(disk_indices)
                    existing.upload_progress = min(
                        85,
                        round(len(disk_indices) / existing.total_chunks * 85),
                    )
                    existing.upload_status = "uploading"
                    existing.error_message = None
                    await self.session.flush()
                    await self.session.refresh(existing)
                    await self.session.commit()
                    return existing

            record = FileRecord(
                file_name=clean_name,
                original_name=clean_name,
                file_type=file_type,
                content_type=payload.content_type,
                file_size=payload.file_size,
                module=payload.module,
                uploader=payload.uploader,
                remark=payload.remark,
                cos_key="",
                cos_url="",
                upload_id=uuid4().hex,
                file_hash=payload.file_hash,
                total_chunks=payload.total_chunks,
                uploaded_chunks=0,
                uploaded_chunk_indices=[],
                upload_progress=0,
                upload_status="uploading",
            )
            await self.repository.create(record)
            await self.session.flush()
            await self.session.refresh(record)
            await self.session.commit()
            return record
        except Exception:
            await self.session.rollback()
            raise

    async def save_chunk(
        self, file_id: int, chunk_index: int, data: bytes
    ) -> FileRecord:
        if not data:
            raise HTTPException(status_code=400, detail="分片内容不能为空")

        try:
            record = await self.repository.find_by_id(file_id, for_update=True)
            if record is None:
                raise HTTPException(status_code=404, detail="文件上传任务不存在")
            if record.upload_status == "completed":
                return record
            if chunk_index < 0 or chunk_index >= record.total_chunks:
                raise HTTPException(status_code=400, detail="分片索引超出范围")

            existing_indices = set(record.uploaded_chunk_indices or [])
            existing_indices.discard(chunk_index)
            # 重传同一分片时，以新分片大小替代旧大小，超限时保留原分片。
            total_staged = len(data) + sum(
                _chunk_path(file_id, idx).stat().st_size
                for idx in existing_indices
                if _chunk_path(file_id, idx).is_file()
            )
            if total_staged > MAX_UPLOAD_BYTES:
                raise HTTPException(status_code=413, detail="文件大小不能超过 20MB")
            if total_staged > record.file_size:
                raise HTTPException(status_code=400, detail="分片总大小超过申报的文件大小")

            target_dir = _chunk_dir(file_id)
            target_dir.mkdir(parents=True, exist_ok=True)
            _chunk_path(file_id, chunk_index).write_bytes(data)
            sorted_indices = sorted(existing_indices | {chunk_index})

            record.uploaded_chunk_indices = sorted_indices
            record.uploaded_chunks = len(sorted_indices)
            record.upload_progress = min(
                85,
                round(len(sorted_indices) / max(record.total_chunks, 1) * 85),
            )
            record.upload_status = "uploading"
            record.error_message = None

            await self.session.flush()
            await self.session.refresh(record)
            await self.session.commit()
            return record
        except Exception:
            await self.session.rollback()
            raise

    async def start_complete_upload(
        self,
        file_id: int,
        background_tasks: BackgroundTasks,
        cos_client: CosStorageClient,
    ) -> FileRecord:
        try:
            record = await self.repository.find_by_id(file_id, for_update=True)
            if record is None:
                raise HTTPException(status_code=404, detail="文件记录不存在")
            if record.upload_status == "completed":
                return record

            missing = [
                idx
                for idx in range(record.total_chunks)
                if not _chunk_path(file_id, idx).is_file()
            ]
            if missing:
                raise HTTPException(
                    status_code=400,
                    detail=f"仍有分片未上传完成: {missing[:5]}",
                )

            try:
                cos_client.validate_config()
            except CosConfigError as exc:
                record.upload_status = "failed"
                record.error_message = str(exc)
                await self.session.commit()
                raise HTTPException(status_code=500, detail=str(exc)) from exc

            record.upload_status = "merging"
            record.upload_progress = max(record.upload_progress, 90)
            record.error_message = None
            await self.session.flush()
            await self.session.refresh(record)
            await self.session.commit()

            background_tasks.add_task(
                finalize_multipart_to_cos, file_id, cos_client
            )
            return record
        except Exception:
            await self.session.rollback()
            raise

    async def update_file(
        self, file_id: int, payload: FileUpdateRequest
    ) -> FileRecord | None:
        updates = payload.model_dump(exclude_unset=True)
        try:
            record = await self.repository.find_by_id(file_id, for_update=True)
            if record is None:
                return None
            for field, value in updates.items():
                setattr(record, field, value)
            await self.session.flush()
            await self.session.refresh(record)
            await self.session.commit()
            return record
        except Exception:
            await self.session.rollback()
            raise

    async def delete_file(
        self, file_id: int, cos_client: CosStorageClient
    ) -> bool:
        try:
            record = await self.repository.find_by_id(file_id, for_update=True)
            if record is None:
                return False

            if record.cos_key:
                try:
                    await cos_client.async_delete_object(record.cos_key)
                except CosConfigError as exc:
                    raise HTTPException(status_code=500, detail=str(exc)) from exc
                except CosUploadError as exc:
                    raise HTTPException(status_code=502, detail=str(exc)) from exc

            shutil.rmtree(_chunk_dir(file_id), ignore_errors=True)
            await self.repository.delete(record)
            await self.session.commit()
            return True
        except Exception:
            await self.session.rollback()
            raise

    async def download_file(
        self, file_id: int, cos_client: CosStorageClient
    ) -> tuple[bytes, str, str | None]:
        record = await self.repository.find_by_id(file_id)
        if record is None:
            raise HTTPException(status_code=404, detail="文件不存在")
        if record.upload_status != "completed" or not record.cos_key:
            raise HTTPException(status_code=400, detail="文件尚未上传完成")

        try:
            data = await cos_client.async_get_object_bytes(record.cos_key)
        except CosConfigError as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc
        except CosUploadError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

        return data, record.file_name, record.content_type


async def finalize_multipart_to_cos(
    file_id: int, cos_client: CosStorageClient
) -> None:
    """后台任务：合并分片并上传至腾讯云 COS，实时更新数据库进度与状态。"""
    async with AsyncSessionFactory() as session:
        repo = FileRepository(session)
        record = await repo.find_by_id(file_id, for_update=True)
        if record is None:
            return

        try:
            chunks: list[bytes] = []
            for idx in range(record.total_chunks):
                chunks.append(_chunk_path(file_id, idx).read_bytes())
            merged = b"".join(chunks)

            if len(merged) > MAX_UPLOAD_BYTES:
                raise ValueError("文件大小不能超过 20MB")

            if len(merged) != record.file_size:
                raise ValueError("合并后的文件大小与申报大小不一致")

            record.upload_progress = 95
            await session.commit()

            result = await cos_client.async_upload_bytes(
                merged,
                record.original_name,
                content_type=record.content_type,
                folder="files",
            )

            record = await repo.find_by_id(file_id, for_update=True)
            if record is None:
                return
            record.cos_key = result.key
            record.cos_url = result.url
            record.file_size = result.size
            record.upload_progress = 100
            record.upload_status = "completed"
            record.error_message = None
            await session.commit()
            shutil.rmtree(_chunk_dir(file_id), ignore_errors=True)
        except Exception as exc:
            logger.exception("合并上传 COS 失败: file_id=%s", file_id, exc_info=exc)
            await session.rollback()
            failed_record = await repo.find_by_id(file_id, for_update=True)
            if failed_record is not None:
                failed_record.upload_status = "failed"
                failed_record.error_message = str(exc)[:500]
                await session.commit()
