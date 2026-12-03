from sqlalchemy import JSON, BigInteger, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.common.models import Base, CreateAtMixin, UpdateAtMixin


class FileRecord(Base, CreateAtMixin, UpdateAtMixin):
    """系统文件管理记录表（含 COS 信息与断点续传进度）"""

    __tablename__ = "sys_files"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    file_name: Mapped[str] = mapped_column(String(255))
    original_name: Mapped[str] = mapped_column(String(255))
    file_type: Mapped[str] = mapped_column(String(30))
    content_type: Mapped[str | None] = mapped_column(String(120), nullable=True)
    file_size: Mapped[int] = mapped_column(BigInteger, default=0)
    module: Mapped[str] = mapped_column(String(60), default="系统文件")
    uploader: Mapped[str] = mapped_column(String(80), default="系统管理员")
    remark: Mapped[str | None] = mapped_column(String(500), nullable=True)

    cos_key: Mapped[str] = mapped_column(String(500), default="")
    cos_url: Mapped[str] = mapped_column(Text, default="")

    upload_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    file_hash: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    total_chunks: Mapped[int] = mapped_column(Integer, default=1)
    uploaded_chunks: Mapped[int] = mapped_column(Integer, default=0)
    uploaded_chunk_indices: Mapped[list[int] | None] = mapped_column(JSON, nullable=True)
    upload_progress: Mapped[int] = mapped_column(Integer, default=0)
    upload_status: Mapped[str] = mapped_column(String(30), default="uploading", index=True)
    error_message: Mapped[str | None] = mapped_column(String(500), nullable=True)
