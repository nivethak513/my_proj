"""Infrastructure models: Hospital, Department, Ward, Bed."""

import uuid
from typing import Optional

from sqlalchemy import String, Boolean, Text, ForeignKey,relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Hospital(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "hospitals"

    name: Mapped[str] = mapped_column(String, nullable=False)
    code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")


class Department(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "departments"

    name: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")


class Ward(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "wards"

    name: Mapped[str] = mapped_column(String, nullable=False)
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("departments.id", ondelete="CASCADE"), nullable=True)
    department_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    floor: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    capacity: Mapped[Optional[int]] = mapped_column(nullable=True)
    ward_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")

    beds: Mapped[list["Bed"]] = relationship(
        back_populates="ward",
        cascade="all, delete-orphan"
    )
 

class Bed(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "beds"

    bed_number: Mapped[str] = mapped_column(String, nullable=False)
    ward_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("wards.id", ondelete="CASCADE"), nullable=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    bed_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="available")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")

    ward: Mapped["Ward"] = relationship(
        back_populates="beds"
    )
