"""
Appointments app models.

Appointment & Scheduling Management:
- Time slots with color-coded availability (Available, Booked, Blocked)
- Links to patient, department, and assigned provider
- Schedule settings (slot duration, working hours) are database-driven.
"""

import uuid
from django.db import models
from django.conf import settings

from core.models import AuditableModel, Hospital, Department


class AppointmentScheduleSettings(models.Model):
    """
    Database-driven calendar configuration per hospital or global.
    When hospital is null, these are the default settings used when no hospital-specific row exists.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='appointment_schedule_settings',
        null=True,
        blank=True,
        help_text='Leave blank for global default.'
    )

    name = models.CharField(
        max_length=100,
        blank=True,
        help_text='e.g. Default, Main Campus'
    )

    slot_duration_minutes = models.PositiveIntegerField(
        default=30,
        help_text='Length of each time slot in minutes (e.g. 15, 30, 60).'
    )

    day_start_hour = models.PositiveIntegerField(
        default=8,
        help_text='First hour of the day (0-23).'
    )

    day_end_hour = models.PositiveIntegerField(
        default=18,
        help_text='Last hour of the day (exclusive; 0-24).'
    )

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'appointments_schedule_settings'
        verbose_name = 'Appointment Schedule Settings'
        verbose_name_plural = 'Appointment Schedule Settings'
        ordering = ['hospital', 'name']
        indexes = [
            models.Index(fields=['hospital']),
            models.Index(fields=['is_active']),
        ]

    def __str__(self):
        if self.hospital:
            return f"{self.hospital.name}: {self.name or 'Schedule'}"
        return self.name or 'Global default'


class AppointmentStatus(models.TextChoices):
    """Appointment status for calendar display and workflow."""
    SCHEDULED = 'scheduled', 'Scheduled'
    COMPLETED = 'completed', 'Completed'
    CANCELLED = 'cancelled', 'Cancelled'
    NO_SHOW = 'no_show', 'No Show'
    BLOCKED = 'blocked', 'Blocked'


class Appointment(AuditableModel):
    """
    A single appointment or blocked slot.

    - Booked: patient is set, status = scheduled (or completed/no_show later).
    - Blocked: patient is null, status = blocked (unavailable time).
    - Available: no Appointment record for that slot.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='appointments',
        null=True,
        blank=True,
        help_text='Null for blocked slots.'
    )

    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='appointments'
    )
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name='appointments'
    )

    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='appointments'
    )

    start_time = models.DateTimeField(db_index=True)
    end_time = models.DateTimeField(db_index=True)

    status = models.CharField(
        max_length=20,
        choices=AppointmentStatus.choices,
        default=AppointmentStatus.SCHEDULED
    )

    reason = models.CharField(max_length=255, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'appointments_appointments'
        ordering = ['start_time']
        indexes = [
            models.Index(fields=['hospital', 'department']),
            models.Index(fields=['start_time', 'end_time']),
            models.Index(fields=['patient']),
            models.Index(fields=['status']),
            models.Index(fields=['assigned_to']),
        ]

    def __str__(self):
        if self.patient:
            return f"{self.start_time:%Y-%m-%d %H:%M} – {self.patient.full_name}"
        return f"{self.start_time:%Y-%m-%d %H:%M} – Blocked"
