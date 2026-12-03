from sqlalchemy import BigInteger, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.common.models import Base, CreateAtMixin, UpdateAtMixin


class DictType(Base, CreateAtMixin, UpdateAtMixin):
    """系统字典分类表"""

    __tablename__ = "sys_dict_types"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(30), default="enabled")
    remark: Mapped[str | None] = mapped_column(String(500), nullable=True)


class DictItem(Base, CreateAtMixin, UpdateAtMixin):
    """系统字典项表"""

    __tablename__ = "sys_dict_items"
    __table_args__ = (
        UniqueConstraint("dict_code", "value", name="uq_sys_dict_items_code_value"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    dict_code: Mapped[str] = mapped_column(String(80), index=True)
    label: Mapped[str] = mapped_column(String(120))
    value: Mapped[str] = mapped_column(String(120))
    tag_type: Mapped[str | None] = mapped_column(String(30), nullable=True)
    sort: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(30), default="enabled")
    remark: Mapped[str | None] = mapped_column(String(500), nullable=True)
