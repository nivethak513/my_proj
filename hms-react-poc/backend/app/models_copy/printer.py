"""Printer, LabelTemplate, PrintJob models."""

import uuid
from typing import Optional
from datetime import datetime

from sqlalchemy import String, Integer, DateTime, Text, ForeignKey, ARRAY
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Printer(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "printers"

    name: Mapped[str] = mapped_column(String, nullable=False)
    printer_id: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    model: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="active")
    supported_formats: Mapped[Optional[list]] = mapped_column(ARRAY(String), nullable=True)
    resolution: Mapped[Optional[str]] = mapped_column(String, nullable=True)


class LabelTemplate(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "label_templates"

    name: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    template_data: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)


class PrintJob(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "print_jobs"

    job_id: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    printer_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("printers.id", ondelete="SET NULL"), nullable=True)
    printer_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    template_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="pending")
    copies: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, server_default="1")
    requested_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
