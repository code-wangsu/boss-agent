from sqlalchemy import Select, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.pagination import paginate
from app.modules.file.models import FileRecord


class FileRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    @paginate
    def query_files(
        self,
        *,
        keyword: str | None = None,
        file_type: str | None = None,
        module: str | None = None,
        upload_status: str | None = None,
    ) -> Select[tuple[FileRecord]]:
        stmt = select(FileRecord)

        if keyword and keyword.strip():
            kw = keyword.strip()
            stmt = stmt.where(
                or_(
                    FileRecord.file_name.contains(kw),
                    FileRecord.original_name.contains(kw),
                    FileRecord.remark.contains(kw),
                )
            )
        if file_type and file_type.strip():
            stmt = stmt.where(FileRecord.file_type == file_type.strip().upper())
        if module and module.strip():
            stmt = stmt.where(FileRecord.module == module.strip())
        if upload_status and upload_status.strip():
            stmt = stmt.where(FileRecord.upload_status == upload_status.strip())

        return stmt.order_by(FileRecord.id.desc())

    async def find_by_id(
        self, file_id: int, *, for_update: bool = False
    ) -> FileRecord | None:
        stmt = select(FileRecord).where(FileRecord.id == file_id)
        if for_update:
            stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def find_resumable(
        self, *, file_hash: str, file_size: int, original_name: str
    ) -> FileRecord | None:
        stmt = (
            select(FileRecord)
            .where(
                FileRecord.file_hash == file_hash,
                FileRecord.file_size == file_size,
                FileRecord.original_name == original_name,
                FileRecord.upload_status.in_(("uploading", "failed")),
            )
            .order_by(FileRecord.id.desc())
        )
        return await self.session.scalar(stmt)

    async def list_by_ids(self, ids: list[int]) -> list[FileRecord]:
        if not ids:
            return []
        stmt = select(FileRecord).where(FileRecord.id.in_(ids))
        return list((await self.session.scalars(stmt)).all())

    async def create(self, record: FileRecord) -> FileRecord:
        self.session.add(record)
        return record

    async def delete(self, record: FileRecord) -> None:
        await self.session.delete(record)
