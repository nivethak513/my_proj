"""Laboratory models: LabOrder, LabResult, LabSample, TestNameList."""

import uuid
from typing import Optional
from datetime import datetime

from sqlalchemy import String, Integer, Boolean, DateTime, ForeignKey, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column,relationship

from app.models.patient import Patient
from app.models.visit import Visit

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class LabOrder(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "lab_orders"
    __table_args__ = (
        CheckConstraint("status IN ('ordered','sample_collected','processing','preliminary','verified','final','cancelled')", name="ck_lo_status"),
        CheckConstraint("priority IN ('routine','urgent','stat','critical')", name="ck_lo_priority"),
    )

    order_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    patient_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=True)
    visit_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("visits.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mrn: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    test_name: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    sample_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="ordered")
    priority: Mapped[str] = mapped_column(String, nullable=False, server_default="routine")
    ordered_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ordered_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_critical: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True, server_default="false")

    patient: Mapped["Patient"] = relationship(
        back_populates="lab_orders"
    )
 
    visit: Mapped["Visit"] = relationship(
        back_populates="lab_orders"
    )
 
    lab_results: Mapped[list["LabResult"]] = relationship(
        back_populates="lab_order",
        cascade="all, delete-orphan"
    )
 
    lab_samples: Mapped[list["LabSample"]] = relationship(
        back_populates="lab_order",
        cascade="all, delete-orphan"
    )


class LabResult(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "lab_results"
    __table_args__ = (
        CheckConstraint("interpretation IN ('normal','low','high','critical_low','critical_high','abnormal')", name="ck_lr_interp"),
    )

    lab_order_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("lab_orders.id", ondelete="CASCADE"), nullable=True)
    parameter: Mapped[str] = mapped_column(String, nullable=False)
    value: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    unit: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reference_range: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    interpretation: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    lab_order: Mapped["LabOrder"] = relationship(
        back_populates="lab_results"
    )


class LabSample(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "lab_samples"
    __table_args__ = (
        CheckConstraint("status IN ('ordered','collected','received','processing','completed')", name="ck_ls_status"),
    )

    sample_id: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    lab_order_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("lab_orders.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    sample_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="ordered")
    progress: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, server_default="0")

    lab_order: Mapped["LabOrder"] = relationship(
        back_populates="lab_samples"
    )


class TestNameList(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "test_name_list"

    name: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    sample_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")
