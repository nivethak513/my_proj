"""Visit model."""
 
import uuid
from typing import Optional
from datetime import date
 
from sqlalchemy import String, Date, ForeignKey, CheckConstraint, text,relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
 
from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.models_copy.patient import Patient
from app.models_copy.medication import MedicationOrder
from app.models_copy.clinical import ClinicalNote
from app.models_copy.clinical import VitalSign
from app.models_copy.laboratory import LabOrder
from app.models_copy.radiology import RadiologyOrder
from app.models_copy.billing import Invoice
 
 
class Visit(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "visits"
    __table_args__ = (
        CheckConstraint("visit_type IN ('opd','ipd','emergency','day_care')", name="ck_visits_type"),
        CheckConstraint("status IN ('open','in_progress','completed','closed','cancelled')", name="ck_visits_status"),
    )
 
    visit_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    patient_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("patients.id", ondelete="CASCADE"), nullable=True)
    patient_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    mrn: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    visit_type: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="open")
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    doctor: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    visit_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=text("CURRENT_DATE"))
    ward: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    bed: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    payment_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
 
    patient: Mapped["Patient"] = relationship(
        back_populates="visits"
    )
 
    clinical_notes: Mapped[list["ClinicalNote"]] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan"
    )
 
    vital_signs: Mapped[list["VitalSign"]] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan"
    )
 
    medication_orders: Mapped[list["MedicationOrder"]] = relationship(
        back_populates="visit"
    )
 
    lab_orders: Mapped[list["LabOrder"]] = relationship(
        back_populates="visit"
    )
 
    radiology_orders: Mapped[list["RadiologyOrder"]] = relationship(
        back_populates="visit"
    )
 
    invoices: Mapped[list["Invoice"]] = relationship(
        back_populates="visit"
    )
 
 