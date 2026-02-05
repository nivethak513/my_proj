"""
Patient models for HMS (Hospital Management System).

Contains:
- Patient Identity (MPI - Master Patient Index)
- Patient registration with unique MRN
- Token management for queuing
- Visit tracking (OPD/IPD)
- ADT (Admission/Discharge/Transfer) workflow
"""

import uuid
from datetime import date
from django.db import models
from django.conf import settings

from core.models import (
    AuditableModel, VersionedModel, SoftDeleteModel,
    Hospital
)


# =============================================================================
# PATIENT IDENTITY (MPI)
# =============================================================================

class Patient(VersionedModel):
    """
    Master Patient Index (MPI) - Core patient identity.
    
    Versioned model - no in-place updates for clinical safety.
    Each change creates a new version.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Medical Record Number (unique per hospital)
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='patients'
    )
    mrn = models.CharField(
        max_length=50,
        db_index=True,
        help_text="Medical Record Number"
    )
    
    # Barcode ID (Code 128)
    barcode_id = models.CharField(
        max_length=100,
        unique=True,
        help_text="Unique barcode identifier (Code 128)"
    )
    qr_code = models.TextField(
        blank=True,
        help_text="QR Code data for mobile scanning"
    )
    
    # Demographics
    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100)
    
    date_of_birth = models.DateField()
    gender = models.CharField(
        max_length=10,
        choices=[
            ('male', 'Male'),
            ('female', 'Female'),
            ('other', 'Other'),
            ('unknown', 'Unknown'),
        ]
    )
    
    # Contact Information (some fields encrypted)
    phone = models.CharField(max_length=20, blank=True)  # Encrypted at application level
    email = models.EmailField(blank=True)
    
    # Address
    address_line1 = models.CharField(max_length=200, blank=True)
    address_line2 = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, default='USA')
    postal_code = models.CharField(max_length=20, blank=True)
    
    # Government IDs (Encrypted)
    national_id = models.CharField(max_length=50, blank=True)  # Encrypted
    passport_number = models.CharField(max_length=50, blank=True)
    
    # Emergency Contact
    emergency_contact_name = models.CharField(max_length=200, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)
    emergency_contact_relationship = models.CharField(max_length=50, blank=True)
    
    # Insurance (Primary)
    insurance_provider = models.ForeignKey(
        'billing.InsuranceProvider',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='patients'
    )
    insurance_id = models.CharField(max_length=100, blank=True)  # Encrypted
    insurance_group = models.CharField(max_length=100, blank=True)
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('active', 'Active'),
            ('inactive', 'Inactive'),
            ('deceased', 'Deceased'),
            ('merged', 'Merged'),
        ],
        default='active'
    )
    
    # Merge/Deduplication
    merged_into = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='merged_patients'
    )
    
    # Metadata
    registered_at = models.DateTimeField(auto_now_add=True)
    registered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='registered_patients'
    )
    
    class Meta:
        db_table = 'hms_patients'
        unique_together = ['hospital', 'mrn', 'version']
        indexes = [
            models.Index(fields=['hospital', 'mrn']),
            models.Index(fields=['barcode_id']),
            models.Index(fields=['first_name', 'last_name']),
            models.Index(fields=['date_of_birth']),
            models.Index(fields=['phone']),
            models.Index(fields=['status']),
            models.Index(fields=['is_current']),
            models.Index(fields=['created_at']),
        ]
    
    def __str__(self):
        return f"{self.mrn} - {self.full_name}"

    @classmethod
    def generate_barcode_id(cls):
        """Generate barcode identifier based on application settings."""
        from core.models import ApplicationSettings

        settings = ApplicationSettings.get_settings()
        prefix = settings.barcode_prefix or ''
        separator = settings.barcode_separator or ''
        length = int(settings.barcode_length or 0)
        leading_zeros = settings.barcode_leading_zeros
        start_number = int(settings.barcode_start_number or 1)

        number = start_number
        while True:
            number_str = str(number)
            if leading_zeros and length:
                number_str = number_str.zfill(length)
            barcode_id = f"{prefix}{separator if prefix and separator else ''}{number_str}"
            if not cls.objects.filter(barcode_id=barcode_id).exists():
                break
            number += 1

        if settings:
            settings.barcode_start_number = number + 1
            settings.save(update_fields=['barcode_start_number', 'updated_at'])
        return barcode_id
    
    @property
    def full_name(self):
        parts = [self.first_name, self.middle_name, self.last_name]
        return ' '.join(p for p in parts if p)
    
    @property
    def age(self):
        today = date.today()
        return today.year - self.date_of_birth.year - (
            (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
        )
    
    def generate_barcode(self):
        """Generate Code 128 barcode for this patient."""
        import barcode
        from barcode.writer import ImageWriter
        from io import BytesIO

        from core.models import ApplicationSettings
        settings = ApplicationSettings.objects.first()
        barcode_format = settings.barcode_format if settings else 'code128'

        if barcode_format == 'qr':
            return self.generate_qr_code()

        barcode_type = barcode_format if barcode_format in ['code128', 'code39', 'ean13'] else 'code128'
        value = self.barcode_id or self.mrn
        code = barcode.get(barcode_type, value, writer=ImageWriter())
        buffer = BytesIO()
        code.write(buffer)
        return buffer.getvalue()
    
    def generate_qr_code(self):
        """Generate QR code for mobile scanning."""
        import qrcode
        from io import BytesIO
        
        data = {
            'mrn': self.mrn,
            'barcode': self.barcode_id,
            'name': self.full_name,
            'dob': str(self.date_of_birth),
        }
        
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(str(data))
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        buffer = BytesIO()
        img.save(buffer, format='PNG')
        return buffer.getvalue()


class PatientIdentifier(AuditableModel):
    """
    Multiple identifiers for a single patient.
    Supports hospital transfers and external system integration.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        Patient,
        on_delete=models.CASCADE,
        related_name='identifiers'
    )
    
    identifier_type = models.CharField(
        max_length=50,
        choices=[
            ('mrn', 'Medical Record Number'),
            ('external_mrn', 'External MRN'),
            ('insurance', 'Insurance ID'),
            ('national_id', 'National ID'),
            ('passport', 'Passport'),
            ('drivers_license', 'Drivers License'),
            ('hl7_pid', 'HL7 Patient ID'),
            ('fhir_id', 'FHIR Patient ID'),
        ]
    )
    identifier_value = models.CharField(max_length=200)
    issuing_authority = models.CharField(max_length=200, blank=True)
    
    is_primary = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    valid_from = models.DateField(null=True, blank=True)
    valid_to = models.DateField(null=True, blank=True)
    
    class Meta:
        db_table = 'hms_patient_identifiers'
        indexes = [
            models.Index(fields=['patient']),
            models.Index(fields=['identifier_type', 'identifier_value']),
        ]
