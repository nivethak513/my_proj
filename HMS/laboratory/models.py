"""
Laboratory models for HMS (Hospital Management System).

Contains:
- Sample tracking (blood, urine, tissue, etc.)
- Lab test orders and results
- Radiology orders and reports
- Status lifecycle tracking
- Result validation and critical value alerts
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
# SAMPLE MANAGEMENT
# =============================================================================

class SampleType(AuditableModel):
    """Master data for sample types."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    
    # Container requirements
    container_type = models.CharField(
        max_length=50,
        choices=[
            ('red_tube', 'Red Top Tube'),
            ('purple_tube', 'Purple/EDTA Tube'),
            ('green_tube', 'Green/Heparin Tube'),
            ('blue_tube', 'Blue/Citrate Tube'),
            ('yellow_tube', 'Yellow/SST Tube'),
            ('grey_tube', 'Grey/Fluoride Tube'),
            ('urine_cup', 'Urine Cup'),
            ('stool_container', 'Stool Container'),
            ('swab', 'Swab'),
            ('slide', 'Slide'),
            ('biopsy_container', 'Biopsy Container'),
            ('other', 'Other'),
        ]
    )
    
    volume_required_ml = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        null=True,
        blank=True
    )
    
    # Storage requirements
    storage_temp = models.CharField(
        max_length=30,
        choices=[
            ('room', 'Room Temperature'),
            ('refrigerated', 'Refrigerated (2-8°C)'),
            ('frozen', 'Frozen (-20°C)'),
            ('deep_frozen', 'Deep Frozen (-80°C)'),
        ],
        default='room'
    )
    
    # Processing
    processing_time_hours = models.PositiveIntegerField(
        default=24,
        help_text="Maximum processing time in hours"
    )
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_sample_types'
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class SampleStatus(models.TextChoices):
    """Sample status lifecycle."""
    ORDERED = 'ordered', 'Ordered'
    COLLECTED = 'collected', 'Collected'
    RECEIVED = 'received', 'Received in Lab'
    PROCESSING = 'processing', 'Processing'
    COMPLETED = 'completed', 'Completed'
    REJECTED = 'rejected', 'Rejected'
    CANCELLED = 'cancelled', 'Cancelled'


class Sample(VersionedModel):
    """
    Sample tracking for laboratory.
    Each visit can have multiple samples.
    Versioned for audit trail.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Link to patient/visit
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='samples'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='samples'
    )
    
    # Sample Identifiers
    sample_id = models.CharField(max_length=50, unique=True)
    barcode_id = models.CharField(max_length=100, unique=True)
    
    # Sample Details
    sample_type = models.ForeignKey(
        SampleType,
        on_delete=models.PROTECT,
        related_name='samples'
    )
    
    # Collection Details
    collection_site = models.CharField(
        max_length=100,
        blank=True,
        help_text="Body site of collection"
    )
    collection_method = models.CharField(
        max_length=100,
        blank=True,
        help_text="Method of collection"
    )
    
    # Status (lifecycle: ordered → collected → received → processing → completed)
    status = models.CharField(
        max_length=20,
        choices=SampleStatus.choices,
        default=SampleStatus.ORDERED
    )
    
    # Timestamps for tracking
    ordered_at = models.DateTimeField(auto_now_add=True)
    collected_at = models.DateTimeField(null=True, blank=True)
    received_at = models.DateTimeField(null=True, blank=True)
    processing_started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    # Personnel
    ordered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='ordered_samples'
    )
    collected_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='collected_samples'
    )
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='received_samples'
    )
    
    # Location tracking
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='samples'
    )
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='samples'
    )
    current_location = models.CharField(max_length=100, blank=True)
    
    # Quality
    quality_status = models.CharField(
        max_length=20,
        choices=[
            ('acceptable', 'Acceptable'),
            ('hemolyzed', 'Hemolyzed'),
            ('lipemic', 'Lipemic'),
            ('insufficient', 'Insufficient'),
            ('contaminated', 'Contaminated'),
            ('clotted', 'Clotted'),
        ],
        default='acceptable'
    )
    
    # Rejection
    rejection_reason = models.TextField(blank=True)
    rejected_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='rejected_samples'
    )
    
    # Notes
    collection_notes = models.TextField(blank=True)
    lab_notes = models.TextField(blank=True)
    
    # Priority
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
    
    class Meta:
        db_table = 'hms_samples'
        indexes = [
            models.Index(fields=['sample_id']),
            models.Index(fields=['barcode_id']),
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['sample_type']),
            models.Index(fields=['status']),
            models.Index(fields=['hospital', 'department']),
            models.Index(fields=['ordered_at']),
            models.Index(fields=['priority']),
            # Composite indexes for common queries
            models.Index(fields=['hospital', 'status', 'ordered_at']),
            models.Index(fields=['department', 'status', 'priority']),
        ]
    
    def __str__(self):
        return f"{self.sample_id} - {self.sample_type.name}"
    
    @classmethod
    def generate_sample_id(cls, hospital):
        """Generate unique sample ID."""
        today = date.today()
        date_part = today.strftime('%Y%m%d')
        
        count = cls.objects.filter(
            hospital=hospital,
            ordered_at__date=today
        ).count() + 1
        
        return f"{hospital.code}-S{date_part}-{count:06d}"
    
    def mark_collected(self, user, notes=''):
        """Mark sample as collected."""
        self.status = SampleStatus.COLLECTED
        self.collected_at = timezone.now()
        self.collected_by = user
        if notes:
            self.collection_notes = notes
        self.save()
    
    def mark_received(self, user, location=''):
        """Mark sample as received in lab."""
        self.status = SampleStatus.RECEIVED
        self.received_at = timezone.now()
        self.received_by = user
        if location:
            self.current_location = location
        self.save()
    
    def start_processing(self):
        """Mark sample as processing."""
        self.status = SampleStatus.PROCESSING
        self.processing_started_at = timezone.now()
        self.save()
    
    def complete(self):
        """Mark sample as completed."""
        self.status = SampleStatus.COMPLETED
        self.completed_at = timezone.now()
        self.save()
    
    def reject(self, user, reason):
        """Reject the sample."""
        self.status = SampleStatus.REJECTED
        self.rejected_by = user
        self.rejection_reason = reason
        self.save()


# =============================================================================
# LAB TEST ORDERS & RESULTS
# =============================================================================

class TestCatalog(AuditableModel):
    """Master catalog of available lab tests."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='tests'
    )
    
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    # Classification
    category = models.CharField(
        max_length=50,
        choices=[
            ('hematology', 'Hematology'),
            ('chemistry', 'Clinical Chemistry'),
            ('microbiology', 'Microbiology'),
            ('immunology', 'Immunology'),
            ('pathology', 'Pathology'),
            ('toxicology', 'Toxicology'),
            ('urinalysis', 'Urinalysis'),
            ('coagulation', 'Coagulation'),
            ('endocrine', 'Endocrine'),
            ('molecular', 'Molecular/Genetics'),
            ('other', 'Other'),
        ]
    )
    
    # Required samples
    required_sample_types = models.ManyToManyField(
        SampleType,
        related_name='tests'
    )
    
    # Standard codes
    loinc_code = models.CharField(max_length=20, blank=True, help_text="LOINC Code")
    cpt_code = models.CharField(max_length=20, blank=True, help_text="CPT Code")
    
    # Processing
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tests'
    )
    turnaround_time_hours = models.PositiveIntegerField(
        default=24,
        help_text="Expected turnaround time in hours"
    )
    
    # Linked service for billing
    service = models.ForeignKey(
        Service,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='lab_tests'
    )
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_test_catalog'
        unique_together = ['hospital', 'code']
        indexes = [
            models.Index(fields=['hospital', 'code']),
            models.Index(fields=['category']),
            models.Index(fields=['loinc_code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class TestParameter(models.Model):
    """Parameters/components within a test (e.g., CBC has RBC, WBC, etc.)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    test = models.ForeignKey(
        TestCatalog,
        on_delete=models.CASCADE,
        related_name='parameters'
    )
    
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=200)
    
    # Result specifications
    result_type = models.CharField(
        max_length=20,
        choices=[
            ('numeric', 'Numeric'),
            ('text', 'Text'),
            ('coded', 'Coded Value'),
            ('boolean', 'Yes/No'),
        ],
        default='numeric'
    )
    
    unit = models.CharField(max_length=50, blank=True)
    
    # Reference ranges
    reference_range_low = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        null=True,
        blank=True
    )
    reference_range_high = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        null=True,
        blank=True
    )
    reference_range_text = models.CharField(max_length=200, blank=True)
    
    # Critical values
    critical_low = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        null=True,
        blank=True
    )
    critical_high = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        null=True,
        blank=True
    )
    
    # LOINC for individual parameter
    loinc_code = models.CharField(max_length=20, blank=True)
    
    display_order = models.PositiveIntegerField(default=0)
    
    class Meta:
        db_table = 'hms_test_parameters'
        unique_together = ['test', 'code']
        ordering = ['display_order', 'name']
        indexes = [
            models.Index(fields=['test']),
            models.Index(fields=['loinc_code']),
        ]


class LabOrderStatus(models.TextChoices):
    """Lab order status lifecycle."""
    ORDERED = 'ordered', 'Ordered'
    SAMPLE_COLLECTED = 'sample_collected', 'Sample Collected'
    PROCESSING = 'processing', 'Processing'
    PRELIMINARY = 'preliminary', 'Preliminary Results'
    VERIFIED = 'verified', 'Verified'
    FINAL = 'final', 'Final'
    AMENDED = 'amended', 'Amended'
    CANCELLED = 'cancelled', 'Cancelled'


class LabOrder(VersionedModel):
    """
    Lab test order.
    Lifecycle: Ordered → Sample Collected → Processing → Verified → Final
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Order identification
    order_number = models.CharField(max_length=50, unique=True)
    
    # Patient/Visit
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='lab_orders'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='lab_orders'
    )
    
    # Hospital/Department
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='lab_orders'
    )
    ordering_department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        related_name='ordered_tests'
    )
    
    # Test ordered
    test = models.ForeignKey(
        TestCatalog,
        on_delete=models.PROTECT,
        related_name='orders'
    )
    
    # Sample (linked after collection)
    sample = models.ForeignKey(
        Sample,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='lab_orders'
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=LabOrderStatus.choices,
        default=LabOrderStatus.ORDERED
    )
    
    # Priority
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
    
    # Clinical Information
    clinical_notes = models.TextField(blank=True)
    diagnosis = models.CharField(max_length=500, blank=True)
    
    # Personnel
    ordered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='ordered_lab_tests'
    )
    
    # Timestamps
    ordered_at = models.DateTimeField(auto_now_add=True)
    expected_completion = models.DateTimeField(null=True, blank=True)
    
    # Flags
    is_critical = models.BooleanField(default=False, help_text="Has critical values")
    critical_notified = models.BooleanField(default=False)
    critical_notified_at = models.DateTimeField(null=True, blank=True)
    critical_notified_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='critical_notifications_received'
    )
    
    class Meta:
        db_table = 'hms_lab_orders'
        indexes = [
            models.Index(fields=['order_number']),
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['test']),
            models.Index(fields=['status']),
            models.Index(fields=['priority']),
            models.Index(fields=['ordered_at']),
            models.Index(fields=['hospital', 'status', 'ordered_at']),
            models.Index(fields=['is_critical', 'critical_notified']),
        ]
    
    def __str__(self):
        return f"{self.order_number} - {self.test.name}"
    
    @classmethod
    def generate_order_number(cls, hospital):
        """Generate unique order number."""
        today = date.today()
        date_part = today.strftime('%Y%m%d')
        
        count = cls.objects.filter(
            hospital=hospital,
            ordered_at__date=today
        ).count() + 1
        
        return f"{hospital.code}-L{date_part}-{count:06d}"


class LabResult(VersionedModel):
    """
    Lab test results.
    Versioned - amendments create new versions.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    order = models.ForeignKey(
        LabOrder,
        on_delete=models.PROTECT,
        related_name='results'
    )
    parameter = models.ForeignKey(
        TestParameter,
        on_delete=models.PROTECT,
        related_name='results'
    )
    
    # Result value
    numeric_value = models.DecimalField(
        max_digits=12,
        decimal_places=4,
        null=True,
        blank=True
    )
    text_value = models.TextField(blank=True)
    coded_value = models.CharField(max_length=100, blank=True)
    
    # Unit (can override parameter default)
    unit = models.CharField(max_length=50, blank=True)
    
    # Interpretation
    interpretation = models.CharField(
        max_length=20,
        choices=[
            ('normal', 'Normal'),
            ('low', 'Low'),
            ('high', 'High'),
            ('critical_low', 'Critical Low'),
            ('critical_high', 'Critical High'),
            ('abnormal', 'Abnormal'),
        ],
        blank=True
    )
    
    # Reference range at time of result
    reference_range_used = models.CharField(max_length=200, blank=True)
    
    # Personnel
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='performed_results'
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_results'
    )
    
    # Timestamps
    performed_at = models.DateTimeField(null=True, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    
    # Notes
    comment = models.TextField(blank=True)
    instrument = models.CharField(max_length=100, blank=True)
    
    class Meta:
        db_table = 'hms_lab_results'
        indexes = [
            models.Index(fields=['order']),
            models.Index(fields=['parameter']),
            models.Index(fields=['interpretation']),
            models.Index(fields=['performed_at']),
        ]
    
    def check_critical_value(self):
        """Check if result is a critical value that needs immediate notification."""
        if self.numeric_value is None:
            return False
        
        param = self.parameter
        if param.critical_low and self.numeric_value <= param.critical_low:
            self.interpretation = 'critical_low'
            return True
        if param.critical_high and self.numeric_value >= param.critical_high:
            self.interpretation = 'critical_high'
            return True
        
        return False


class LabReport(VersionedModel):
    """
    Finalized lab report for an order.
    Contains overall interpretation and digital signature.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    order = models.OneToOneField(
        LabOrder,
        on_delete=models.PROTECT,
        related_name='report'
    )
    
    # Report content
    interpretation = models.TextField(blank=True)
    comments = models.TextField(blank=True)
    methodology = models.TextField(blank=True)
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('draft', 'Draft'),
            ('preliminary', 'Preliminary'),
            ('final', 'Final'),
            ('amended', 'Amended'),
            ('corrected', 'Corrected'),
        ],
        default='draft'
    )
    
    # Authorization
    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='reported_labs'
    )
    authorized_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='authorized_labs'
    )
    
    # Timestamps
    reported_at = models.DateTimeField(null=True, blank=True)
    authorized_at = models.DateTimeField(null=True, blank=True)
    
    # Digital signature
    digital_signature = models.TextField(blank=True)
    
    # Amendment
    amendment_reason = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_lab_reports'
        indexes = [
            models.Index(fields=['order']),
            models.Index(fields=['status']),
            models.Index(fields=['reported_at']),
        ]
