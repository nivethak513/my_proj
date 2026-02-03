from datetime import date, datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr


# ---------- Vitals ----------

class VitalCreate(BaseModel):
    type: str
    measured_at: datetime
    value: dict


class VitalResponse(BaseModel):
    id: UUID
    type: str
    value: dict
    measured_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Medical History ----------

class MedicalHistoryCreate(BaseModel):
    category: str
    description: str


class MedicalHistoryResponse(MedicalHistoryCreate):
    id: UUID
    recorded_at: datetime

    class Config:
        from_attributes = True


# ---------- Diagnoses ----------

class DiagnosisCreate(BaseModel):
    code: str | None = None
    name: str
    status: str = "active"
    diagnosed_at: datetime | None = None
    notes: str | None = None


class DiagnosisResponse(DiagnosisCreate):
    id: UUID

    class Config:
        from_attributes = True


# ---------- Lab Reports (metadata) ----------

class LabReportCreate(BaseModel):
    report_type: str
    file_name: str
    file_url: str
    content_type: str | None = None


class LabReportResponse(LabReportCreate):
    id: UUID
    uploaded_at: datetime

    class Config:
        from_attributes = True


# ---------- Patient ----------

class PatientBase(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    phone: str
    email: EmailStr | None = None


class PatientCreate(PatientBase):
    """Creates ONLY the patient profile/identity."""
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None


class PatientResponse(PatientBase):
    id: UUID
    created_at: datetime

    vitals: List[VitalResponse] = []
    medical_history: List[MedicalHistoryResponse] = []
    diagnoses: List[DiagnosisResponse] = []
    lab_reports: List[LabReportResponse] = []

    class Config:
        from_attributes = True


# ---------- Timeline ----------

class TimelineEvent(BaseModel):
    event_type: str                 # "vital" | "diagnosis" | "medical_history" | "lab_report"
    occurred_at: datetime
    id: UUID
    is_deleted: bool = False
    deleted_at: datetime | None = None
    data: dict


class PatientTimelineResponse(BaseModel):
    patient_id: UUID
    events: List[TimelineEvent]
