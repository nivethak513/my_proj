"""Queue Token model."""

from typing import Optional
from datetime import datetime

from sqlalchemy import String, DateTime, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class QueueToken(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "queue_tokens"
    __table_args__ = (
        CheckConstraint("priority IN ('normal','urgent','emergency','vip')", name="ck_qt_priority"),
        CheckConstraint("status IN ('waiting','called','in_progress','completed','no_show')", name="ck_qt_status"),
    )

    token_number: Mapped[str] = mapped_column(String, nullable=False)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    priority: Mapped[str] = mapped_column(String, nullable=False, server_default="normal")
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="waiting")
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    counter: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(String, nullable=True)
