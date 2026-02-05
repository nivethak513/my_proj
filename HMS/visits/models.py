"""
Visits app models.
"""

import uuid
from datetime import date
from django.conf import settings
from django.db import models

from core.models import VersionedModel, AuditableModel, Hospital, Department, Ward, Bed


class VisitStatus(models.TextChoices):
    """Visit status lifecycle."""
    OPEN = 'open', 'Open'
    IN_PROGRESS = 'in_progress', 'In Progress'
    COMPLETED = 'completed', 'Completed'
    CLOSED = 'closed', 'Closed'
    CANCELLED = 'cancelled', 'Cancelled'


class Visit(VersionedModel):
    """
    Patient visit - can be OPD or IPD.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='visits'
    )

    visit_number = models.CharField(max_length=50, unique=True)
    barcode_id = models.CharField(max_length=100, unique=True)

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='visits'
    )
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name='visits'
    )

    visit_type = models.CharField(
        max_length=20,
        choices=[
            ('opd', 'Outpatient'),
            ('ipd', 'Inpatient'),
            ('emergency', 'Emergency'),
            ('day_care', 'Day Care'),
        ]
    )

    status = models.CharField(
        max_length=20,
        choices=VisitStatus.choices,
        default=VisitStatus.OPEN
    )

    visit_date = models.DateField(default=date.today)
    check_in_time = models.DateTimeField(null=True, blank=True)
    check_out_time = models.DateTimeField(null=True, blank=True)

    admission_date = models.DateTimeField(null=True, blank=True)
    discharge_date = models.DateTimeField(null=True, blank=True)
    expected_discharge = models.DateTimeField(null=True, blank=True)

    ward = models.ForeignKey(
        Ward,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='current_visits'
    )
    bed = models.ForeignKey(
        Bed,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='current_visit'
    )

    attending_doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='attended_visits'
    )
    primary_nurse = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='primary_nurse_visits'
    )

    chief_complaint = models.TextField(blank=True)

    primary_diagnosis = models.ForeignKey(
        'clinical.Diagnosis',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='primary_visits'
    )

    payment_type = models.CharField(
        max_length=20,
        choices=[
            ('self_pay', 'Self Pay'),
            ('insurance', 'Insurance'),
            ('corporate', 'Corporate'),
            ('government', 'Government'),
        ],
        default='self_pay'
    )

    class Meta:
        db_table = 'visits_visits'
        indexes = [
            models.Index(fields=['patient']),
            models.Index(fields=['visit_number']),
            models.Index(fields=['barcode_id']),
            models.Index(fields=['hospital', 'department']),
            models.Index(fields=['visit_type']),
            models.Index(fields=['status']),
            models.Index(fields=['visit_date']),
            models.Index(fields=['attending_doctor']),
            models.Index(fields=['created_at']),
            models.Index(fields=['hospital', 'status', 'visit_date']),
        ]

    def __str__(self):
        return f"{self.visit_number} - {self.patient.full_name}"

    @classmethod
    def generate_visit_number(cls, hospital, visit_type):
        """
        Generate a visit number based on centralized ApplicationSettings.
        Supports formats: sequential, date_based, hospital_date
        """
        from core.models import ApplicationSettings
        
        settings = ApplicationSettings.get_settings()
        today = date.today()
        
        # Get the sequence count based on format
        if settings.visit_nr_format == 'sequential':
            # Global sequential number
            count = cls.objects.count() + settings.visit_nr_start_number
        elif settings.visit_nr_format == 'date_based':
            # Reset sequence daily
            count = cls.objects.filter(visit_date=today).count() + settings.visit_nr_start_number
        else:  # hospital_date (default)
            # Reset sequence daily per hospital
            count = cls.objects.filter(
                hospital=hospital,
                visit_date=today
            ).count() + settings.visit_nr_start_number
        
        # Format the sequence number
        if settings.visit_nr_leading_zeros:
            seq_str = str(count).zfill(settings.visit_nr_length)
        else:
            seq_str = str(count)
        
        # Build the visit number based on format
        prefix = settings.visit_nr_prefix
        separator = settings.visit_nr_separator
        date_part = today.strftime('%Y%m%d')
        
        if settings.visit_nr_format == 'sequential':
            # Just prefix + sequence
            if prefix:
                return f"{prefix}{separator}{seq_str}"
            return seq_str
        elif settings.visit_nr_format == 'date_based':
            # Prefix + date + sequence
            if prefix:
                return f"{prefix}{separator}{date_part}{separator}{seq_str}"
            return f"{date_part}{separator}{seq_str}"
        else:  # hospital_date
            # Hospital code + prefix + date + sequence
            if prefix:
                return f"{hospital.code}{separator}{prefix}{date_part}{separator}{seq_str}"
            return f"{hospital.code}{separator}{date_part}{separator}{seq_str}"

    def transition_status(self, new_status, user=None):
        valid_transitions = {
            VisitStatus.OPEN: [VisitStatus.IN_PROGRESS, VisitStatus.CANCELLED],
            VisitStatus.IN_PROGRESS: [VisitStatus.COMPLETED, VisitStatus.CANCELLED],
            VisitStatus.COMPLETED: [VisitStatus.CLOSED],
            VisitStatus.CLOSED: [],
            VisitStatus.CANCELLED: [],
        }

        if new_status not in valid_transitions.get(self.status, []):
            raise ValueError(
                f"Cannot transition from {self.status} to {new_status}"
            )

        self.status = new_status
        self.save()


class BedAllocation(AuditableModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    visit = models.ForeignKey(
        Visit,
        on_delete=models.CASCADE,
        related_name='bed_allocations'
    )
    bed = models.ForeignKey(
        Bed,
        on_delete=models.PROTECT,
        related_name='allocations'
    )

    allocated_at = models.DateTimeField(auto_now_add=True)
    released_at = models.DateTimeField(null=True, blank=True)

    is_current = models.BooleanField(default=True)

    change_reason = models.CharField(
        max_length=50,
        choices=[
            ('admission', 'Initial Admission'),
            ('transfer', 'Transfer'),
            ('upgrade', 'Room Upgrade'),
            ('downgrade', 'Room Downgrade'),
            ('medical', 'Medical Requirement'),
            ('discharge', 'Discharge'),
        ],
        default='admission'
    )
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'visits_bed_allocations'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['bed']),
            models.Index(fields=['is_current']),
            models.Index(fields=['allocated_at']),
        ]


class Transfer(AuditableModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    visit = models.ForeignKey(
        Visit,
        on_delete=models.CASCADE,
        related_name='transfers'
    )

    from_department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name='transfers_out'
    )
    from_ward = models.ForeignKey(
        Ward,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='transfers_out'
    )
    from_bed = models.ForeignKey(
        Bed,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='transfers_out'
    )

    to_department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name='transfers_in'
    )
    to_ward = models.ForeignKey(
        Ward,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='transfers_in'
    )
    to_bed = models.ForeignKey(
        Bed,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='transfers_in'
    )

    requested_at = models.DateTimeField(auto_now_add=True)
    transferred_at = models.DateTimeField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=[
            ('requested', 'Requested'),
            ('approved', 'Approved'),
            ('in_transit', 'In Transit'),
            ('completed', 'Completed'),
            ('cancelled', 'Cancelled'),
        ],
        default='requested'
    )

    transfer_reason = models.TextField()

    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='transfer_requests'
    )
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='transfer_approvals'
    )

    class Meta:
        db_table = 'visits_transfers'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['status']),
            models.Index(fields=['requested_at']),
        ]


class Discharge(VersionedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    visit = models.OneToOneField(
        Visit,
        on_delete=models.PROTECT,
        related_name='discharge'
    )

    discharge_type = models.CharField(
        max_length=30,
        choices=[
            ('normal', 'Normal Discharge'),
            ('against_advice', 'Left Against Medical Advice'),
            ('transferred', 'Transferred to Another Facility'),
            ('deceased', 'Deceased'),
            ('absconded', 'Absconded'),
        ]
    )

    discharge_date = models.DateTimeField()

    discharge_summary = models.TextField()
    discharge_diagnosis = models.TextField()
    treatment_given = models.TextField()

    follow_up_required = models.BooleanField(default=False)
    follow_up_date = models.DateField(null=True, blank=True)
    follow_up_instructions = models.TextField(blank=True)

    discharge_medications = models.TextField(blank=True)

    condition_at_discharge = models.CharField(
        max_length=30,
        choices=[
            ('improved', 'Improved'),
            ('unchanged', 'Unchanged'),
            ('deteriorated', 'Deteriorated'),
            ('cured', 'Cured'),
            ('deceased', 'Deceased'),
        ],
        blank=True
    )

    discharged_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='discharges_done'
    )

    class Meta:
        db_table = 'visits_discharges'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['discharge_date']),
            models.Index(fields=['discharge_type']),
        ]
