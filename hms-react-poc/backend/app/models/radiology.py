"""Radiology models: RadiologyOrder, RadiologyReport, ProcedureList."""
 
import uuid
from typing import Optional
from datetime import datetime
 
from sqlalchemy import String, Boolean, DateTime, Text, ForeignKey, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column,relationship
 
from app.models.patient import Patient
from app.models.visit import Visit
 
from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
 
 
class RadiologyOrder(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "radiology_orders"
    __table_args__ = (
        CheckConstraint("status IN ('ordered','scheduled','in_progress','completed','reported','verified','final','cancelled')", name="ck_ro_status"),
        CheckConstraint("priority IN ('routine','urgent','stat')", name="ck_ro_priority"),
    )
 
    order_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    accession_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    patient_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=True)
    visit_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("visits.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mrn: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    procedure_name: Mapped[str] = mapped_column(String, nullable=False)
    modality: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    body_part: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="ordered")
    priority: Mapped[str] = mapped_column(String, nullable=False, server_default="routine")
    ordered_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    scheduled_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    has_critical_finding: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True, server_default="false")
 
    patient: Mapped["Patient"] = relationship(
        back_populates="radiology_orders"
    )
 
    visit: Mapped["Visit"] = relationship(
        back_populates="radiology_orders"
    )
 
    report: Mapped["RadiologyReport"] = relationship(
        back_populates="radiology_order",
        uselist=False,
        cascade="all, delete-orphan"
    )
 
 
 
class RadiologyReport(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "radiology_reports"
 
    radiology_order_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("radiology_orders.id", ondelete="CASCADE"), nullable=True)
    findings: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    impression: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    technique: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reported_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    verified_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_critical: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True, server_default="false")
    critical_communicated_to: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    radiology_order: Mapped["RadiologyOrder"] = relationship(
        back_populates="report"
    )
 
 
class ProcedureList(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "procedure_list"
 
    name: Mapped[str] = mapped_column(String, nullable=False)
    modality: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    body_part: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")
 