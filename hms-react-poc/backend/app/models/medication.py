"""Medication models: MedicationOrder, MedicationAdministration, MedicationList."""

import uuid
from typing import Optional
from datetime import datetime

from sqlalchemy import String, Boolean, DateTime, Text, ForeignKey, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column,relationship

from app.models.patient import Patient
from app.models.visit import Visit

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class MedicationOrder(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "medication_orders"
    __table_args__ = (
        CheckConstraint("status IN ('draft','ordered','verified','dispensed','administered','completed','discontinued','held')", name="ck_mo_status"),
        CheckConstraint("priority IN ('routine','urgent','stat')", name="ck_mo_priority"),
    )

    order_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    patient_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=True)
    visit_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("visits.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mrn: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    medication: Mapped[str] = mapped_column(String, nullable=False)
    dose: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    route: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    frequency: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="draft")
    priority: Mapped[str] = mapped_column(String, nullable=False, server_default="routine")
    ordered_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ordered_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    allergy_checked: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True, server_default="false")
    interaction_checked: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True, server_default="false")

    patient: Mapped["Patient"] = relationship(
        back_populates="medication_orders"
    )
 
    visit: Mapped["Visit"] = relationship(
        back_populates="medication_orders"
    )
 
    administrations: Mapped[list["MedicationAdministration"]] = relationship(
        back_populates="medication_order",
        cascade="all, delete-orphan"
    )


class MedicationAdministration(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "medication_administrations"
    __table_args__ = (
        CheckConstraint("status IN ('scheduled','given','held','refused','not_given')", name="ck_ma_status"),
    )

    medication_order_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("medication_orders.id", ondelete="CASCADE"), nullable=True)
    scheduled_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    medication: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="scheduled")
    administered_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    medication_order: Mapped[Optional["MedicationOrder"]] = relationship(
        "MedicationOrder",
        back_populates="administrations"
    )


class MedicationList(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "medication_list"

    name: Mapped[str] = mapped_column(String, nullable=False)
    generic_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    form: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    strength: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    manufacturer: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")
