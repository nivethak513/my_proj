"""Common Pydantic schemas: pagination, sorting, standard responses."""

from pydantic import BaseModel, field_validator
from typing import Optional, List, Any, Generic, TypeVar
import uuid
from datetime import datetime, date, time

T = TypeVar("T")


class PaginationParams(BaseModel):
    page: int = 1
    page_size: int = 50


class ListResponse(BaseModel):
    data: List[Any]
    total: int
    page: int = 1
    page_size: int = 50


class MessageResponse(BaseModel):
    message: str


class IDResponse(BaseModel):
    id: uuid.UUID


# ── Patient Schemas ──────────────────────────

class PatientBase(BaseModel):
    mrn: str
    barcode: Optional[str] = None
    name: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    street_address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    country: Optional[str] = None
    emergency_contact: Optional[str] = None
    next_of_kin_name: Optional[str] = None
    next_of_kin_relationship: Optional[str] = None
    insurance_id: Optional[str] = None
    status: str = "active"
    department: Optional[str] = None
    last_visit: Optional[date] = None
    created_by: Optional[str] = None
    modified_by: Optional[str] = None

    @field_validator('date_of_birth', 'last_visit', mode='before')
    @classmethod
    def parse_date(cls, v):
        if isinstance(v, str):
            return date.fromisoformat(v)
        return v


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    name: Optional[str] = None
    barcode: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    street_address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    country: Optional[str] = None
    emergency_contact: Optional[str] = None
    next_of_kin_name: Optional[str] = None
    next_of_kin_relationship: Optional[str] = None
    insurance_id: Optional[str] = None
    status: Optional[str] = None
    department: Optional[str] = None
    last_visit: Optional[date] = None
    created_by: Optional[str] = None
    modified_by: Optional[str] = None

    @field_validator('date_of_birth', 'last_visit', mode='before')
    @classmethod
    def parse_date(cls, v):
        if isinstance(v, str):
            return date.fromisoformat(v)
        return v


class PatientOut(PatientBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Visit Schemas ──────────────────────────

class VisitBase(BaseModel):
    visit_number: str
    patient_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    visit_type: str
    status: str = "open"
    department: Optional[str] = None
    doctor: Optional[str] = None
    visit_date: Optional[date] = None
    ward: Optional[str] = None
    bed: Optional[str] = None
    payment_type: Optional[str] = None

    @field_validator('visit_date', mode='before')
    @classmethod
    def parse_visit_date(cls, v):
        if isinstance(v, str):
            return date.fromisoformat(v)
        return v


class VisitCreate(VisitBase):
    pass


class VisitUpdate(BaseModel):
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    visit_type: Optional[str] = None
    status: Optional[str] = None
    department: Optional[str] = None
    doctor: Optional[str] = None
    visit_date: Optional[date] = None
    ward: Optional[str] = None
    bed: Optional[str] = None
    payment_type: Optional[str] = None

    @field_validator('visit_date', mode='before')
    @classmethod
    def parse_visit_date(cls, v):
        if isinstance(v, str):
            return date.fromisoformat(v)
        return v


class VisitOut(VisitBase):
    id: uuid.UUID
    visit_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Clinical Note Schemas ──────────────────

class ClinicalNoteBase(BaseModel):
    visit_id: Optional[uuid.UUID] = None
    visit_number: Optional[str] = None
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    note_type: str
    title: str
    content: Optional[str] = None
    author: str
    author_role: Optional[str] = None
    status: str = "draft"
    note_date: Optional[datetime] = None
    department: Optional[str] = None


class ClinicalNoteCreate(ClinicalNoteBase):
    pass


class ClinicalNoteUpdate(BaseModel):
    note_type: Optional[str] = None
    title: Optional[str] = None
    content: Optional[str] = None
    status: Optional[str] = None
    department: Optional[str] = None


class ClinicalNoteOut(ClinicalNoteBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Vital Sign Schemas ───────────────────

class VitalSignBase(BaseModel):
    visit_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    recorded_at: Optional[datetime] = None
    temperature: Optional[float] = None
    pulse: Optional[int] = None
    bp_systolic: Optional[int] = None
    bp_diastolic: Optional[int] = None
    spo2: Optional[int] = None
    respiratory_rate: Optional[int] = None
    recorded_by: Optional[str] = None


class VitalSignCreate(VitalSignBase):
    pass


class VitalSignOut(VitalSignBase):
    id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Allergy Schemas ──────────────────────

class AllergyBase(BaseModel):
    patient_id: Optional[uuid.UUID] = None
    allergen: str
    allergy_type: Optional[str] = None
    severity: Optional[str] = None
    reaction: Optional[str] = None
    status: str = "active"


class AllergyCreate(AllergyBase):
    pass


class AllergyUpdate(BaseModel):
    allergen: Optional[str] = None
    allergy_type: Optional[str] = None
    severity: Optional[str] = None
    reaction: Optional[str] = None
    status: Optional[str] = None


class AllergyOut(AllergyBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Medication Schemas ───────────────────

class MedicationOrderBase(BaseModel):
    order_number: str
    patient_id: Optional[uuid.UUID] = None
    visit_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    medication: str
    dose: Optional[str] = None
    route: Optional[str] = None
    frequency: Optional[str] = None
    status: str = "draft"
    priority: str = "routine"
    ordered_by: Optional[str] = None
    ordered_at: Optional[datetime] = None
    allergy_checked: Optional[bool] = False
    interaction_checked: Optional[bool] = False


class MedicationOrderCreate(MedicationOrderBase):
    pass


class MedicationOrderUpdate(BaseModel):
    medication: Optional[str] = None
    dose: Optional[str] = None
    route: Optional[str] = None
    frequency: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    allergy_checked: Optional[bool] = None
    interaction_checked: Optional[bool] = None


class MedicationOrderOut(MedicationOrderBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MedAdminBase(BaseModel):
    medication_order_id: Optional[uuid.UUID] = None
    scheduled_time: datetime
    medication: Optional[str] = None
    status: str = "scheduled"
    administered_by: Optional[str] = None
    notes: Optional[str] = None


class MedAdminCreate(MedAdminBase):
    pass


class MedAdminOut(MedAdminBase):
    id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class MedicationListBase(BaseModel):
    name: str
    generic_name: Optional[str] = None
    category: Optional[str] = None
    form: Optional[str] = None
    strength: Optional[str] = None
    manufacturer: Optional[str] = None
    is_active: bool = True


class MedicationListCreate(MedicationListBase):
    pass


class MedicationListOut(MedicationListBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Lab Schemas ──────────────────────────

class LabOrderBase(BaseModel):
    order_number: str
    patient_id: Optional[uuid.UUID] = None
    visit_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    test_name: str
    category: Optional[str] = None
    sample_id: Optional[str] = None
    status: str = "ordered"
    priority: str = "routine"
    ordered_by: Optional[str] = None
    ordered_at: Optional[datetime] = None
    is_critical: Optional[bool] = False


class LabOrderCreate(LabOrderBase):
    pass


class LabOrderUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    is_critical: Optional[bool] = None
    sample_id: Optional[str] = None


class LabOrderOut(LabOrderBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LabResultBase(BaseModel):
    lab_order_id: Optional[uuid.UUID] = None
    parameter: str
    value: Optional[str] = None
    unit: Optional[str] = None
    reference_range: Optional[str] = None
    interpretation: Optional[str] = None


class LabResultCreate(LabResultBase):
    pass


class LabResultOut(LabResultBase):
    id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class LabSampleBase(BaseModel):
    sample_id: str
    lab_order_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    sample_type: Optional[str] = None
    status: str = "ordered"
    progress: Optional[int] = 0


class LabSampleCreate(LabSampleBase):
    pass


class LabSampleOut(LabSampleBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TestNameListBase(BaseModel):
    name: str
    category: Optional[str] = None
    sample_type: Optional[str] = None
    is_active: bool = True


class TestNameListCreate(TestNameListBase):
    pass


class TestNameListOut(TestNameListBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Radiology Schemas ────────────────────

class RadiologyOrderBase(BaseModel):
    order_number: str
    accession_number: Optional[str] = None
    patient_id: Optional[uuid.UUID] = None
    visit_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    procedure_name: str
    modality: Optional[str] = None
    body_part: Optional[str] = None
    status: str = "ordered"
    priority: str = "routine"
    ordered_by: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    has_critical_finding: Optional[bool] = False


class RadiologyOrderCreate(RadiologyOrderBase):
    pass


class RadiologyOrderUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    has_critical_finding: Optional[bool] = None
    scheduled_date: Optional[datetime] = None


class RadiologyOrderOut(RadiologyOrderBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RadiologyReportBase(BaseModel):
    radiology_order_id: Optional[uuid.UUID] = None
    findings: Optional[str] = None
    impression: Optional[str] = None
    technique: Optional[str] = None
    reported_by: Optional[str] = None
    verified_by: Optional[str] = None
    is_critical: Optional[bool] = False
    critical_communicated_to: Optional[str] = None


class RadiologyReportCreate(RadiologyReportBase):
    pass


class RadiologyReportOut(RadiologyReportBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProcedureListBase(BaseModel):
    name: str
    modality: Optional[str] = None
    body_part: Optional[str] = None
    category: Optional[str] = None
    is_active: bool = True


class ProcedureListCreate(ProcedureListBase):
    pass


class ProcedureListOut(ProcedureListBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Billing Schemas ──────────────────────

class InvoiceBase(BaseModel):
    invoice_number: str
    patient_id: Optional[uuid.UUID] = None
    visit_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    mrn: Optional[str] = None
    visit_number: Optional[str] = None
    invoice_date: Optional[date] = None
    total_amount: float = 0
    amount_paid: float = 0
    balance_due: float = 0
    status: str = "draft"
    payment_type: Optional[str] = None

    @field_validator('invoice_date', mode='before')
    @classmethod
    def parse_invoice_date(cls, v):
        if isinstance(v, str):
            return date.fromisoformat(v)
        return v


class InvoiceCreate(InvoiceBase):
    pass


class InvoiceUpdate(BaseModel):
    total_amount: Optional[float] = None
    amount_paid: Optional[float] = None
    balance_due: Optional[float] = None
    status: Optional[str] = None
    payment_type: Optional[str] = None


class InvoiceOut(InvoiceBase):
    id: uuid.UUID
    invoice_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PaymentBase(BaseModel):
    receipt_number: str
    invoice_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    amount: float
    payment_method: Optional[str] = None
    payment_date: Optional[date] = None
    status: str = "completed"

    @field_validator('payment_date', mode='before')
    @classmethod
    def parse_payment_date(cls, v):
        if isinstance(v, str):
            return date.fromisoformat(v)
        return v


class PaymentCreate(PaymentBase):
    pass


class PaymentOut(PaymentBase):
    id: uuid.UUID
    payment_date: Optional[date] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class InsuranceClaimBase(BaseModel):
    claim_number: str
    invoice_id: Optional[uuid.UUID] = None
    patient_name: Optional[str] = None
    billed_amount: float = 0
    allowed_amount: Optional[float] = 0
    paid_amount: Optional[float] = 0
    status: str = "pending"


class InsuranceClaimCreate(InsuranceClaimBase):
    pass


class InsuranceClaimOut(InsuranceClaimBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Queue Schemas ────────────────────────

class QueueTokenBase(BaseModel):
    token_number: str
    patient_name: Optional[str] = None
    department: Optional[str] = None
    priority: str = "normal"
    status: str = "waiting"
    issued_at: Optional[datetime] = None
    counter: Optional[str] = None
    assigned_to: Optional[str] = None


class QueueTokenCreate(QueueTokenBase):
    pass


class QueueTokenUpdate(BaseModel):
    status: Optional[str] = None
    counter: Optional[str] = None
    assigned_to: Optional[str] = None


class QueueTokenOut(QueueTokenBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Appointment Schemas ──────────────────

class AppointmentBase(BaseModel):
    patient_name: Optional[str] = None
    patient_id: Optional[uuid.UUID] = None
    department: Optional[str] = None
    doctor: Optional[str] = None
    appointment_time: str
    appointment_date: str
    duration: Optional[str] = None
    status: str = "scheduled"
    reason: Optional[str] = None


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    patient_name: Optional[str] = None
    department: Optional[str] = None
    doctor: Optional[str] = None
    appointment_time: Optional[str] = None
    appointment_date: Optional[str] = None
    duration: Optional[str] = None
    status: Optional[str] = None
    reason: Optional[str] = None


class AppointmentOut(AppointmentBase):
    id: uuid.UUID
    appointment_time: Any = None
    appointment_date: Any = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Infrastructure Schemas ───────────────

class HospitalBase(BaseModel):
    name: str
    code: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_active: bool = True


class HospitalCreate(HospitalBase):
    pass


class HospitalOut(HospitalBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DepartmentBase(BaseModel):
    name: str
    code: Optional[str] = None
    is_active: bool = True


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentOut(DepartmentBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class WardBase(BaseModel):
    name: str
    department_id: Optional[uuid.UUID] = None
    department_name: Optional[str] = None
    floor: Optional[str] = None
    capacity: Optional[int] = None
    ward_type: Optional[str] = None
    is_active: bool = True


class WardCreate(WardBase):
    pass


class WardOut(WardBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class BedBase(BaseModel):
    bed_number: str
    ward_id: Optional[uuid.UUID] = None
    ward_name: Optional[str] = None
    bed_type: Optional[str] = None
    status: str = "available"
    is_active: bool = True


class BedCreate(BedBase):
    pass


class BedOut(BedBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Printer / Label Schemas ──────────────

class PrinterBase(BaseModel):
    name: str
    printer_id: str
    model: Optional[str] = None
    ip_address: Optional[str] = None
    status: str = "active"
    supported_formats: Optional[list] = None
    resolution: Optional[str] = None


class PrinterCreate(PrinterBase):
    pass


class PrinterOut(PrinterBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LabelTemplateBase(BaseModel):
    name: str
    description: Optional[str] = None
    template_data: Optional[str] = None
    created_by: Optional[str] = None


class LabelTemplateCreate(LabelTemplateBase):
    pass


class LabelTemplateOut(LabelTemplateBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PrintJobBase(BaseModel):
    job_id: str
    printer_id: Optional[uuid.UUID] = None
    printer_name: Optional[str] = None
    template_name: Optional[str] = None
    status: str = "pending"
    copies: Optional[int] = 1
    requested_by: Optional[str] = None


class PrintJobCreate(PrintJobBase):
    pass


class PrintJobOut(PrintJobBase):
    id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Audit Schemas ────────────────────────

class AuditLogBase(BaseModel):
    timestamp: Optional[datetime] = None
    user_email: Optional[str] = None
    user_role: Optional[str] = None
    action: str
    model_name: Optional[str] = None
    object_repr: Optional[str] = None
    ip_address: Optional[str] = None
    department: Optional[str] = None
    metadata_: Optional[dict] = None


class AuditLogCreate(AuditLogBase):
    pass


class AuditLogOut(BaseModel):
    id: uuid.UUID
    timestamp: datetime
    user_email: Optional[str] = None
    user_role: Optional[str] = None
    action: str
    model_name: Optional[str] = None
    object_repr: Optional[str] = None
    ip_address: Optional[str] = None
    department: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Settings Schemas ─────────────────────

class SettingBase(BaseModel):
    key: str
    value: Optional[str] = None
    category: str = "general"
    description: Optional[str] = None


class SettingCreate(SettingBase):
    pass


class SettingOut(SettingBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── User Schemas ─────────────────────────

class UserBase(BaseModel):
    name: str
    email: str
    role: Optional[str] = None
    status: str = "Active"
    employee_id: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    hospital_ids: Optional[list] = None
    department_ids: Optional[list] = None
    permissions: Optional[dict] = None


class UserCreate(UserBase):
    password: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    employee_id: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    hospital_ids: Optional[list] = None
    department_ids: Optional[list] = None
    permissions: Optional[dict] = None


class UserOut(UserBase):
    id: uuid.UUID
    user_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime
    last_login: Optional[datetime] = None
    created_by: Optional[str] = None
    modified_by: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Profile Schemas ──────────────────────

class ProfileBase(BaseModel):
    display_name: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    avatar_url: Optional[str] = None


class ProfileUpdate(ProfileBase):
    pass


class ProfileOut(ProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── RBAC Schemas ─────────────────────────

class RBACPermissionBase(BaseModel):
    role: str
    module: str
    access_level: str = "-"


class RBACPermissionCreate(RBACPermissionBase):
    pass


class RBACPermissionOut(RBACPermissionBase):
    id: uuid.UUID

    model_config = {"from_attributes": True}


# ── Dashboard Schemas ────────────────────

class DashboardStats(BaseModel):
    total_patients: int = 0
    active_visits: int = 0
    queue_tokens: int = 0
    lab_orders: int = 0
    pending_bills: int = 0


class RecentActivity(BaseModel):
    id: uuid.UUID
    timestamp: datetime
    action: str
    model_name: Optional[str] = None
    object_repr: Optional[str] = None
    user_email: Optional[str] = None

    model_config = {"from_attributes": True}
