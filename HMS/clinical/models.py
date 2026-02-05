"""
Clinical models for HMS (Hospital Management System).

Contains:
- Clinical documentation (SOAP notes, progress notes)
- Diagnoses (ICD-10 codes)
- Procedures (CPT codes)
- Vitals and observations
- Medication orders (pharmacy integration)
- All versioned for clinical safety
"""

import uuid
from datetime import date
from django.db import models
from django.utils import timezone
from django.conf import settings

from core.models import (
    AuditableModel, VersionedModel, Hospital, Department, Service
)


# =============================================================================
# DIAGNOSIS & PROCEDURE CODES
# =============================================================================

class Diagnosis(models.Model):
    """ICD-10 Diagnosis codes master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    code = models.CharField(max_length=20, unique=True, help_text="ICD-10 Code")
    description = models.TextField()
    short_description = models.CharField(max_length=200)
    
    category = models.CharField(max_length=100, blank=True)
    chapter = models.CharField(max_length=200, blank=True)
    
    is_billable = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    
    # Effective dates
    effective_from = models.DateField(null=True, blank=True)
    effective_to = models.DateField(null=True, blank=True)
    
    class Meta:
        db_table = 'hms_diagnoses'
        ordering = ['code']
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.short_description}"


class Procedure(models.Model):
    """CPT/Procedure codes master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    code = models.CharField(max_length=20, unique=True, help_text="CPT Code")
    description = models.TextField()
    short_description = models.CharField(max_length=200)
    
    category = models.CharField(max_length=100, blank=True)
    
    # Work RVU for pricing
    work_rvu = models.DecimalField(
        max_digits=8,
        decimal_places=4,
        null=True,
        blank=True,
        help_text="Work Relative Value Units"
    )
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_procedures'
        ordering = ['code']
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.short_description}"


# =============================================================================
# CLINICAL DOCUMENTATION
# =============================================================================

class ClinicalNote(VersionedModel):
    """
    Base model for clinical notes.
    Versioned - no destructive updates for clinical safety.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Patient/Visit
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='clinical_notes'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='clinical_notes'
    )
    
    # Note Type
    note_type = models.CharField(
        max_length=50,
        choices=[
            ('soap', 'SOAP Note'),
            ('progress', 'Progress Note'),
            ('admission', 'Admission Note'),
            ('discharge', 'Discharge Note'),
            ('consultation', 'Consultation'),
            ('procedure', 'Procedure Note'),
            ('nursing', 'Nursing Note'),
            ('history_physical', 'History & Physical'),
            ('operative', 'Operative Note'),
            ('transfer', 'Transfer Note'),
        ]
    )
    
    # Content
    title = models.CharField(max_length=200, blank=True)
    content = models.TextField()
    
    # SOAP Components (if SOAP note)
    subjective = models.TextField(blank=True, help_text="Subjective findings")
    objective = models.TextField(blank=True, help_text="Objective findings")
    assessment = models.TextField(blank=True, help_text="Assessment")
    plan = models.TextField(blank=True, help_text="Plan")
    
    # Author
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='clinical_notes'
    )
    author_role = models.CharField(max_length=50)
    
    # Department
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        related_name='clinical_notes'
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('draft', 'Draft'),
            ('signed', 'Signed'),
            ('cosigned', 'Co-Signed'),
            ('amended', 'Amended'),
            ('addendum', 'Has Addendum'),
        ],
        default='draft'
    )
    
    # Signing
    signed_at = models.DateTimeField(null=True, blank=True)
    digital_signature = models.TextField(blank=True)
    
    # Co-signature (for students/residents)
    requires_cosign = models.BooleanField(default=False)
    cosigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='cosigned_notes'
    )
    cosigned_at = models.DateTimeField(null=True, blank=True)
    
    # Timestamps
    note_datetime = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = 'hms_clinical_notes'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['note_type']),
            models.Index(fields=['author']),
            models.Index(fields=['status']),
            models.Index(fields=['note_datetime']),
            models.Index(fields=['is_current']),
        ]
    
    def __str__(self):
        return f"{self.note_type} - {self.patient} - {self.note_datetime.date()}"
    
    def sign(self, user, signature=''):
        """Sign the clinical note."""
        self.status = 'signed'
        self.signed_at = timezone.now()
        self.digital_signature = signature
        self.save()


class NoteAddendum(VersionedModel):
    """Addendum to a clinical note."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    parent_note = models.ForeignKey(
        ClinicalNote,
        on_delete=models.PROTECT,
        related_name='addenda'
    )
    
    content = models.TextField()
    reason = models.TextField(help_text="Reason for addendum")
    
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='note_addenda'
    )
    
    signed_at = models.DateTimeField(null=True, blank=True)
    digital_signature = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_note_addenda'
        ordering = ['-created_at']


# =============================================================================
# VITALS & OBSERVATIONS
# =============================================================================

class VitalSign(VersionedModel):
    """
    Patient vital signs.
    Time-series data - partitioned by date.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Patient/Visit
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='vitals'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='vitals'
    )
    
    # Observation time
    observed_at = models.DateTimeField(default=timezone.now)
    observation_date = models.DateField(default=date.today, db_index=True)  # For partitioning
    
    # Vital Signs
    temperature = models.DecimalField(
        max_digits=4,
        decimal_places=1,
        null=True,
        blank=True,
        help_text="Temperature in Celsius"
    )
    temperature_site = models.CharField(
        max_length=20,
        choices=[
            ('oral', 'Oral'),
            ('axillary', 'Axillary'),
            ('tympanic', 'Tympanic'),
            ('rectal', 'Rectal'),
            ('temporal', 'Temporal'),
        ],
        blank=True
    )
    
    pulse = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Heart rate (bpm)"
    )
    pulse_site = models.CharField(max_length=50, blank=True)
    pulse_rhythm = models.CharField(
        max_length=20,
        choices=[
            ('regular', 'Regular'),
            ('irregular', 'Irregular'),
        ],
        blank=True
    )
    
    respiratory_rate = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Breaths per minute"
    )
    
    blood_pressure_systolic = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Systolic BP (mmHg)"
    )
    blood_pressure_diastolic = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Diastolic BP (mmHg)"
    )
    bp_position = models.CharField(
        max_length=20,
        choices=[
            ('sitting', 'Sitting'),
            ('standing', 'Standing'),
            ('supine', 'Supine'),
        ],
        blank=True
    )
    bp_site = models.CharField(max_length=50, blank=True)
    
    oxygen_saturation = models.DecimalField(
        max_digits=4,
        decimal_places=1,
        null=True,
        blank=True,
        help_text="SpO2 (%)"
    )
    oxygen_therapy = models.CharField(max_length=100, blank=True)
    fio2 = models.DecimalField(
        max_digits=4,
        decimal_places=1,
        null=True,
        blank=True,
        help_text="FiO2 (%)"
    )
    
    # Pain Assessment
    pain_score = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Pain score (0-10)"
    )
    pain_location = models.CharField(max_length=100, blank=True)
    
    # Height/Weight (for BMI calculation)
    height_cm = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        null=True,
        blank=True
    )
    weight_kg = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True
    )
    
    # Level of Consciousness
    consciousness = models.CharField(
        max_length=20,
        choices=[
            ('alert', 'Alert'),
            ('verbal', 'Responds to Verbal'),
            ('pain', 'Responds to Pain'),
            ('unresponsive', 'Unresponsive'),
        ],
        blank=True
    )
    gcs_eye = models.PositiveIntegerField(null=True, blank=True)
    gcs_verbal = models.PositiveIntegerField(null=True, blank=True)
    gcs_motor = models.PositiveIntegerField(null=True, blank=True)
    
    # Blood Glucose
    blood_glucose = models.DecimalField(
        max_digits=5,
        decimal_places=1,
        null=True,
        blank=True,
        help_text="Blood glucose (mg/dL)"
    )
    blood_glucose_timing = models.CharField(
        max_length=20,
        choices=[
            ('fasting', 'Fasting'),
            ('random', 'Random'),
            ('pre_meal', 'Pre-meal'),
            ('post_meal', 'Post-meal'),
        ],
        blank=True
    )
    
    # Recorded by
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='recorded_vitals'
    )
    
    # Notes
    notes = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_vital_signs'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['observed_at']),
            models.Index(fields=['observation_date']),
            models.Index(fields=['patient', 'observation_date']),
        ]
    
    def __str__(self):
        return f"Vitals - {self.patient} - {self.observed_at}"
    
    @property
    def bmi(self):
        """Calculate BMI if height and weight are available."""
        if self.height_cm and self.weight_kg:
            height_m = float(self.height_cm) / 100
            return round(float(self.weight_kg) / (height_m ** 2), 1)
        return None
    
    @property
    def gcs_total(self):
        """Calculate total GCS score."""
        scores = [self.gcs_eye, self.gcs_verbal, self.gcs_motor]
        if all(s is not None for s in scores):
            return sum(scores)
        return None


# =============================================================================
# PATIENT DIAGNOSES (Per Visit)
# =============================================================================

class PatientDiagnosis(VersionedModel):
    """
    Diagnoses assigned to a patient during a visit.
    Versioned - maintains history of diagnosis changes.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='diagnoses'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='diagnoses'
    )
    
    diagnosis = models.ForeignKey(
        Diagnosis,
        on_delete=models.PROTECT,
        related_name='patient_diagnoses'
    )
    
    # Diagnosis classification
    diagnosis_type = models.CharField(
        max_length=20,
        choices=[
            ('admitting', 'Admitting'),
            ('working', 'Working'),
            ('final', 'Final'),
            ('secondary', 'Secondary'),
            ('complication', 'Complication'),
        ]
    )
    
    is_primary = models.BooleanField(default=False)
    sequence = models.PositiveIntegerField(default=1)
    
    # Clinical details
    onset_date = models.DateField(null=True, blank=True)
    resolution_date = models.DateField(null=True, blank=True)
    clinical_status = models.CharField(
        max_length=20,
        choices=[
            ('active', 'Active'),
            ('resolved', 'Resolved'),
            ('chronic', 'Chronic'),
            ('remission', 'In Remission'),
        ],
        default='active'
    )
    
    # Certainty
    certainty = models.CharField(
        max_length=20,
        choices=[
            ('confirmed', 'Confirmed'),
            ('presumptive', 'Presumptive'),
            ('rule_out', 'Rule Out'),
            ('differential', 'Differential'),
        ],
        default='confirmed'
    )
    
    # Clinical note reference
    notes = models.TextField(blank=True)
    
    # Recorded by
    diagnosed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='diagnoses_made'
    )
    diagnosed_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = 'hms_patient_diagnoses'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['diagnosis']),
            models.Index(fields=['diagnosis_type']),
            models.Index(fields=['is_primary']),
            models.Index(fields=['clinical_status']),
        ]
        ordering = ['sequence', '-is_primary']


class PatientProcedure(VersionedModel):
    """
    Procedures performed on a patient during a visit.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='procedures'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='procedures'
    )
    
    procedure = models.ForeignKey(
        Procedure,
        on_delete=models.PROTECT,
        related_name='patient_procedures'
    )
    
    # Procedure details
    procedure_date = models.DateTimeField()
    location = models.CharField(max_length=100, blank=True)
    laterality = models.CharField(
        max_length=20,
        choices=[
            ('left', 'Left'),
            ('right', 'Right'),
            ('bilateral', 'Bilateral'),
            ('na', 'N/A'),
        ],
        default='na'
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('scheduled', 'Scheduled'),
            ('in_progress', 'In Progress'),
            ('completed', 'Completed'),
            ('cancelled', 'Cancelled'),
            ('aborted', 'Aborted'),
        ],
        default='scheduled'
    )
    
    # Personnel
    primary_surgeon = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='procedures_primary'
    )
    assistant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='procedures_assisted'
    )
    anesthesiologist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='procedures_anesthesia'
    )
    
    # Duration
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    
    # Anesthesia
    anesthesia_type = models.CharField(
        max_length=30,
        choices=[
            ('general', 'General'),
            ('regional', 'Regional'),
            ('local', 'Local'),
            ('sedation', 'Sedation'),
            ('none', 'None'),
        ],
        blank=True
    )
    
    # Notes
    pre_op_notes = models.TextField(blank=True)
    operative_notes = models.TextField(blank=True)
    post_op_notes = models.TextField(blank=True)
    
    # Complications
    complications = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_patient_procedures'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['procedure']),
            models.Index(fields=['procedure_date']),
            models.Index(fields=['status']),
        ]


# =============================================================================
# MEDICATION ORDERS
# =============================================================================

class Medication(models.Model):
    """Master medication catalog."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Drug identification
    generic_name = models.CharField(max_length=200)
    brand_name = models.CharField(max_length=200, blank=True)
    
    # NDC (National Drug Code) for US
    ndc = models.CharField(max_length=20, blank=True)
    
    # Classification
    drug_class = models.CharField(max_length=100, blank=True)
    therapeutic_class = models.CharField(max_length=100, blank=True)
    
    # Form and strength
    form = models.CharField(
        max_length=50,
        choices=[
            ('tablet', 'Tablet'),
            ('capsule', 'Capsule'),
            ('liquid', 'Liquid'),
            ('injection', 'Injection'),
            ('cream', 'Cream'),
            ('ointment', 'Ointment'),
            ('drops', 'Drops'),
            ('patch', 'Patch'),
            ('inhaler', 'Inhaler'),
            ('suppository', 'Suppository'),
            ('powder', 'Powder'),
        ]
    )
    strength = models.CharField(max_length=100)
    unit = models.CharField(max_length=50)
    
    # Control status
    controlled_substance = models.BooleanField(default=False)
    schedule = models.CharField(max_length=10, blank=True)  # DEA Schedule
    
    # Status
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_medications'
        indexes = [
            models.Index(fields=['generic_name']),
            models.Index(fields=['brand_name']),
            models.Index(fields=['ndc']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.generic_name} {self.strength} {self.form}"


class MedicationOrderStatus(models.TextChoices):
    """Medication order status lifecycle."""
    DRAFT = 'draft', 'Draft'
    ORDERED = 'ordered', 'Ordered'
    VERIFIED = 'verified', 'Pharmacist Verified'
    DISPENSED = 'dispensed', 'Dispensed'
    ADMINISTERED = 'administered', 'Administered'
    COMPLETED = 'completed', 'Completed'
    DISCONTINUED = 'discontinued', 'Discontinued'
    CANCELLED = 'cancelled', 'Cancelled'
    HELD = 'held', 'On Hold'


class MedicationOrder(VersionedModel):
    """
    Medication/Pharmacy order.
    Versioned - no silent overwrites.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Order identification
    order_number = models.CharField(max_length=50, unique=True)
    
    # Patient/Visit
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='medication_orders'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='medication_orders'
    )
    
    # Medication
    medication = models.ForeignKey(
        Medication,
        on_delete=models.PROTECT,
        related_name='orders'
    )
    
    # Dosing
    dose = models.DecimalField(max_digits=10, decimal_places=3)
    dose_unit = models.CharField(max_length=20)
    route = models.CharField(
        max_length=30,
        choices=[
            ('oral', 'Oral (PO)'),
            ('iv', 'Intravenous (IV)'),
            ('im', 'Intramuscular (IM)'),
            ('sc', 'Subcutaneous (SC)'),
            ('topical', 'Topical'),
            ('inhalation', 'Inhalation'),
            ('rectal', 'Rectal (PR)'),
            ('sublingual', 'Sublingual (SL)'),
            ('transdermal', 'Transdermal'),
            ('ophthalmic', 'Ophthalmic'),
            ('otic', 'Otic'),
            ('nasal', 'Nasal'),
        ]
    )
    
    # Frequency
    frequency = models.CharField(max_length=50)  # e.g., "BID", "TID", "Q8H"
    frequency_hours = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Interval in hours"
    )
    prn = models.BooleanField(default=False, help_text="As needed")
    prn_reason = models.CharField(max_length=200, blank=True)
    
    # Duration
    start_date = models.DateTimeField()
    end_date = models.DateTimeField(null=True, blank=True)
    duration_days = models.PositiveIntegerField(null=True, blank=True)
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=MedicationOrderStatus.choices,
        default=MedicationOrderStatus.ORDERED
    )
    
    # Priority
    priority = models.CharField(
        max_length=20,
        choices=[
            ('routine', 'Routine'),
            ('urgent', 'Urgent'),
            ('stat', 'STAT'),
        ],
        default='routine'
    )
    
    # Clinical
    indication = models.TextField(blank=True)
    special_instructions = models.TextField(blank=True)
    
    # Allergies/Interactions (checked flag)
    allergy_checked = models.BooleanField(default=False)
    interaction_checked = models.BooleanField(default=False)
    override_reason = models.TextField(blank=True)
    
    # Personnel
    ordered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='medication_orders'
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_medication_orders'
    )
    
    # Timestamps
    ordered_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    
    # Discontinuation
    discontinued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='discontinued_medications'
    )
    discontinued_at = models.DateTimeField(null=True, blank=True)
    discontinue_reason = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_medication_orders'
        indexes = [
            models.Index(fields=['order_number']),
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['medication']),
            models.Index(fields=['status']),
            models.Index(fields=['ordered_at']),
            models.Index(fields=['status', 'start_date']),
        ]
    
    def __str__(self):
        return f"{self.order_number} - {self.medication}"


class MedicationAdministration(VersionedModel):
    """
    Record of medication administration (MAR - Medication Administration Record).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    order = models.ForeignKey(
        MedicationOrder,
        on_delete=models.PROTECT,
        related_name='administrations'
    )
    
    # Scheduled vs actual
    scheduled_time = models.DateTimeField()
    administered_time = models.DateTimeField(null=True, blank=True)
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('scheduled', 'Scheduled'),
            ('given', 'Given'),
            ('held', 'Held'),
            ('refused', 'Refused'),
            ('not_given', 'Not Given'),
            ('self_admin', 'Self-Administered'),
        ],
        default='scheduled'
    )
    
    # Actual dose (may differ from ordered)
    dose_given = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        null=True,
        blank=True
    )
    dose_unit = models.CharField(max_length=20, blank=True)
    
    # Route (actual)
    route = models.CharField(max_length=30, blank=True)
    site = models.CharField(max_length=50, blank=True)  # For injections
    
    # Administered by
    administered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='medications_administered'
    )
    witnessed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='medications_witnessed'
    )
    
    # For controlled substances
    waste_amount = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        null=True,
        blank=True
    )
    waste_witnessed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='waste_witnessed'
    )
    
    # Notes
    notes = models.TextField(blank=True)
    not_given_reason = models.CharField(max_length=200, blank=True)
    
    class Meta:
        db_table = 'hms_medication_administration'
        indexes = [
            models.Index(fields=['order']),
            models.Index(fields=['scheduled_time']),
            models.Index(fields=['status']),
            models.Index(fields=['administered_time']),
        ]
        ordering = ['scheduled_time']


# =============================================================================
# ALLERGIES
# =============================================================================

class PatientAllergy(VersionedModel):
    """Patient allergy record."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='allergies'
    )
    
    # Allergen
    allergen_type = models.CharField(
        max_length=30,
        choices=[
            ('drug', 'Drug'),
            ('food', 'Food'),
            ('environmental', 'Environmental'),
            ('other', 'Other'),
        ]
    )
    allergen = models.CharField(max_length=200)
    
    # Reaction
    reaction = models.TextField(help_text="Description of allergic reaction")
    severity = models.CharField(
        max_length=20,
        choices=[
            ('mild', 'Mild'),
            ('moderate', 'Moderate'),
            ('severe', 'Severe'),
            ('life_threatening', 'Life-Threatening'),
        ]
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('active', 'Active'),
            ('inactive', 'Inactive'),
            ('resolved', 'Resolved'),
            ('refuted', 'Refuted'),
        ],
        default='active'
    )
    
    # Onset
    onset_date = models.DateField(null=True, blank=True)
    
    # Recorded by
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='allergies_recorded'
    )
    recorded_at = models.DateTimeField(auto_now_add=True)
    
    # Verification
    verified = models.BooleanField(default=False)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='allergies_verified'
    )
    
    class Meta:
        db_table = 'hms_patient_allergies'
        indexes = [
            models.Index(fields=['patient']),
            models.Index(fields=['allergen_type']),
            models.Index(fields=['status']),
        ]
