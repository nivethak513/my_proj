from uuid import uuid4

from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import relationship

from database import Base


class Patient(Base):
    __tablename__ = "patients"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)

    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    date_of_birth = Column(Date, nullable=True)

    gender = Column(String, nullable=False)
    phone = Column(String, nullable=False)

    # NOTE: schema allows email to be None, so DB must allow NULL too.
    email = Column(String, nullable=True)

    created_at = Column(DateTime, default=func.now())

    # Soft delete
    is_deleted = Column(Boolean, nullable=False, default=False)
    deleted_at = Column(DateTime, nullable=True)

    # Relationships
    vitals = relationship("Vital", back_populates="patient", cascade="all, delete-orphan")
    medical_history = relationship("MedicalHistory", back_populates="patient", cascade="all, delete-orphan")
    diagnoses = relationship("Diagnosis", back_populates="patient", cascade="all, delete-orphan")
    lab_reports = relationship("LabReport", back_populates="patient", cascade="all, delete-orphan")


class Vital(Base):
    __tablename__ = "vitals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)

    type = Column(String, nullable=False)
    measured_at = Column(DateTime, nullable=False)
    value = Column(JSON, nullable=False)

    created_at = Column(DateTime, default=func.now())

    # Soft delete
    is_deleted = Column(Boolean, nullable=False, default=False)
    deleted_at = Column(DateTime, nullable=True)

    patient = relationship("Patient", back_populates="vitals")


class LabReport(Base):
    __tablename__ = "lab_reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)

    report_type = Column(String, nullable=False)
    file_name = Column(String, nullable=False)
    file_url = Column(String, nullable=False)
    content_type = Column(String, nullable=True)

    uploaded_at = Column(DateTime, default=func.now())

    # Soft delete
    is_deleted = Column(Boolean, nullable=False, default=False)
    deleted_at = Column(DateTime, nullable=True)

    patient = relationship("Patient", back_populates="lab_reports")


class MedicalHistory(Base):
    __tablename__ = "medical_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)

    category = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    recorded_at = Column(DateTime, default=func.now())

    # Soft delete
    is_deleted = Column(Boolean, nullable=False, default=False)
    deleted_at = Column(DateTime, nullable=True)

    patient = relationship("Patient", back_populates="medical_history")


class Diagnosis(Base):
    __tablename__ = "diagnoses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    patient_id = Column(UUID(as_uuid=True), ForeignKey("patients.id"), nullable=False)

    code = Column(String, nullable=True)
    name = Column(String, nullable=False)
    status = Column(String, default="active", nullable=False)

    diagnosed_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)

    # Soft delete
    is_deleted = Column(Boolean, nullable=False, default=False)
    deleted_at = Column(DateTime, nullable=True)

    patient = relationship("Patient", back_populates="diagnoses")
