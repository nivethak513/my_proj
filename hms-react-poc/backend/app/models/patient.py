"""Patient model."""

from typing import Optional
from datetime import date

from sqlalchemy import String, Integer, Text, Date, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column,relationship

# from app.models.visit import Visit
# from app.models.appointment import Appointment
# from app.models.medication import MedicationOrder
# from app.models.clinical import Allergy
# from app.models.laboratory import LabOrder
# from app.models.radiology import RadiologyOrder
# from app.models.billing import Invoice

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Patient(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "patients"
    __table_args__ = (
        CheckConstraint("status IN ('active','inactive','deceased')", name="ck_patients_status"),
    )

    mrn: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    barcode: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    first_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    last_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    full_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    date_of_birth: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    gender: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    blood_group: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    street_address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    zip_code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    country: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    emergency_contact: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    next_of_kin_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    next_of_kin_relationship: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    insurance_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="active")
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    last_visit: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    created_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    modified_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    visits: Mapped[list["Visit"]] = relationship(
        back_populates="patient",
        cascade="all, delete-orphan"
    )
 
    appointments: Mapped[list["Appointment"]] = relationship(
        back_populates="patient"
    )
 
    allergies: Mapped[list["Allergy"]] = relationship(
        back_populates="patient",
        cascade="all, delete-orphan"
    )
 
    medication_orders: Mapped[list["MedicationOrder"]] = relationship(
        back_populates="patient"
    )
 
    lab_orders: Mapped[list["LabOrder"]] = relationship(
        back_populates="patient"
    )
 
    radiology_orders: Mapped[list["RadiologyOrder"]] = relationship(
        back_populates="patient"
    )
 
    invoices: Mapped[list["Invoice"]] = relationship(
        back_populates="patient"
    )

    allergies = relationship(
        "Allergy",
        back_populates="patient",
        cascade="all, delete-orphan"
    )
