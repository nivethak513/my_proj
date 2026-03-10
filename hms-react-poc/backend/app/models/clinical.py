"""Clinical models: ClinicalNote, VitalSign, Allergy."""

import uuid
from typing import Optional
from datetime import datetime
from decimal import Decimal

from sqlalchemy import String, Integer, Text, DateTime, Numeric, ForeignKey, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column,relationship

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ClinicalNote(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "clinical_notes"
    __table_args__ = (
        CheckConstraint("note_type IN ('soap','progress','admission','discharge','consultation','procedure','nursing')", name="ck_cn_type"),
        CheckConstraint("status IN ('draft','signed','cosigned','amended')", name="ck_cn_status"),
    )

    visit_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("visits.id", ondelete="CASCADE"), nullable=True)
    visit_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mrn: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    note_type: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    content: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    author: Mapped[str] = mapped_column(String, nullable=False)
    author_role: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="draft")
    note_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    visit = relationship(
        "Visit",
        back_populates="clinical_notes"
    )


class VitalSign(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "vital_signs"

    visit_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("visits.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mrn: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    temperature: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 1), nullable=True)
    pulse: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    bp_systolic: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    bp_diastolic: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    spo2: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    respiratory_rate: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    recorded_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    visit = relationship(
        "Visit",
        back_populates="vital_signs"
    )


class Allergy(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "allergies"
    __table_args__ = (
        CheckConstraint("severity IN ('mild','moderate','severe','life_threatening')", name="ck_allergy_sev"),
        CheckConstraint("status IN ('active','inactive')", name="ck_allergy_status"),
    )

    patient_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=True)
    allergen: Mapped[str] = mapped_column(String, nullable=False)
    allergy_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    severity: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reaction: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="active")

    patient = relationship(
        "Patient",
        back_populates="allergies"
    )
