"""Models for scans app."""

import uuid
from datetime import date
from django.conf import settings
from django.db import models

from core.models import VersionedModel, AuditableModel, Hospital, Department


class ImagingModality(AuditableModel):
    """Master data for imaging modalities."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    modality_type = models.CharField(
        max_length=30,
        choices=[
            ('xray', 'X-Ray'),
            ('ct', 'CT Scan'),
            ('mri', 'MRI'),
            ('ultrasound', 'Ultrasound'),
            ('mammography', 'Mammography'),
            ('fluoroscopy', 'Fluoroscopy'),
            ('nuclear', 'Nuclear Medicine'),
            ('pet', 'PET Scan'),
            ('dexa', 'DEXA'),
            ('angiography', 'Angiography'),
            ('echocardiography', 'Echocardiography'),
        ]
    )

    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='modalities'
    )

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'scans_imaging_modalities'

    def __str__(self):
        return f"{self.code} - {self.name}"


class RadiologyProcedure(AuditableModel):
    """Master data for radiology procedures."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    
    # We use CharField choices to match ImagingModality.modality_type choices
    modality_type = models.CharField(
        max_length=30,
        choices=ImagingModality._meta.get_field('modality_type').choices
    )

    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'scans_radiology_procedures'
        ordering = ['name']

    def __str__(self):
        return f"[{self.modality_type.upper()}] {self.name}"


class RadiologyOrderStatus(models.TextChoices):
    """Radiology order status lifecycle."""
    ORDERED = 'ordered', 'Ordered'
    SCHEDULED = 'scheduled', 'Scheduled'
    IN_PROGRESS = 'in_progress', 'In Progress'
    COMPLETED = 'completed', 'Imaging Completed'
    REPORTED = 'reported', 'Report in Progress'
    VERIFIED = 'verified', 'Verified'
    FINAL = 'final', 'Final'
    CANCELLED = 'cancelled', 'Cancelled'


class RadiologyOrder(VersionedModel):
    """Radiology/Imaging order."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    order_number = models.CharField(max_length=50, unique=True)
    accession_number = models.CharField(max_length=50, unique=True)

    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='radiology_orders'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='radiology_orders'
    )

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='radiology_orders'
    )
    ordering_department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        related_name='ordered_imaging'
    )

    modality = models.ForeignKey(
        ImagingModality,
        on_delete=models.PROTECT,
        related_name='orders'
    )
    procedure_name = models.CharField(max_length=200)
    body_part = models.CharField(max_length=100)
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

    status = models.CharField(
        max_length=20,
        choices=RadiologyOrderStatus.choices,
        default=RadiologyOrderStatus.ORDERED
    )

    priority = models.CharField(
        max_length=20,
        choices=[
            ('routine', 'Routine'),
            ('urgent', 'Urgent'),
            ('stat', 'STAT'),
            ('critical', 'Critical/Emergency'),
        ],
        default='routine'
    )

    clinical_history = models.TextField(blank=True)
    indication = models.TextField(blank=True)

    scheduled_date = models.DateTimeField(null=True, blank=True)
    room = models.CharField(max_length=50, blank=True)

    ordered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='ordered_radiology'
    )
    technologist = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='performed_imaging'
    )

    ordered_at = models.DateTimeField(auto_now_add=True)
    imaging_started_at = models.DateTimeField(null=True, blank=True)
    imaging_completed_at = models.DateTimeField(null=True, blank=True)

    contrast_used = models.BooleanField(default=False)
    contrast_type = models.CharField(max_length=100, blank=True)
    contrast_dose = models.CharField(max_length=50, blank=True)

    special_instructions = models.TextField(blank=True)

    class Meta:
        db_table = 'scans_radiology_orders'
        indexes = [
            models.Index(fields=['order_number']),
            models.Index(fields=['accession_number']),
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['modality']),
            models.Index(fields=['status']),
            models.Index(fields=['priority']),
            models.Index(fields=['ordered_at']),
            models.Index(fields=['scheduled_date']),
            models.Index(fields=['hospital', 'status', 'ordered_at']),
        ]

    def __str__(self):
        return f"{self.order_number} - {self.procedure_name}"

    @classmethod
    def generate_order_number(cls, hospital):
        """Generate unique order number."""
        today = date.today()
        date_part = today.strftime('%Y%m%d')

        count = cls.objects.filter(
            hospital=hospital,
            ordered_at__date=today
        ).count() + 1

        return f"{hospital.code}-R{date_part}-{count:06d}"


class RadiologyReport(VersionedModel):
    """Radiology report with findings."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    order = models.OneToOneField(
        RadiologyOrder,
        on_delete=models.PROTECT,
        related_name='report'
    )

    findings = models.TextField()
    impression = models.TextField()
    technique = models.TextField(blank=True)
    comparison = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=[
            ('draft', 'Draft'),
            ('preliminary', 'Preliminary'),
            ('final', 'Final'),
            ('amended', 'Amended'),
            ('addendum', 'Addendum'),
        ],
        default='draft'
    )

    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='radiology_reports'
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_radiology'
    )

    reported_at = models.DateTimeField(null=True, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    digital_signature = models.TextField(blank=True)

    has_critical_finding = models.BooleanField(default=False)
    critical_finding_communicated = models.BooleanField(default=False)
    critical_finding_communicated_to = models.CharField(max_length=200, blank=True)
    critical_finding_communicated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'scans_radiology_reports'
        indexes = [
            models.Index(fields=['order']),
            models.Index(fields=['status']),
            models.Index(fields=['reported_at']),
            models.Index(fields=['has_critical_finding']),
        ]
