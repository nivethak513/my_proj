"""Appointment model."""

import uuid
from typing import Optional
from datetime import date, time

from sqlalchemy import String, Date, Time, ForeignKey, CheckConstraint,relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models_copy.patient import Patient

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Appointment(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "appointments"
    __table_args__ = (
        CheckConstraint("status IN ('scheduled','completed','cancelled','no_show','blocked')", name="ck_appt_status"),
    )

    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    patient_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="SET NULL"), nullable=True)
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    doctor: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    appointment_time: Mapped[time] = mapped_column(Time, nullable=False)
    appointment_date: Mapped[date] = mapped_column(Date, nullable=False)
    duration: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="scheduled")
    reason: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    patient: Mapped["Patient"] = relationship(
        back_populates="appointments"
    )
