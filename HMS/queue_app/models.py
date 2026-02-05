"""
Queue app models.
"""

import uuid
from datetime import date
from django.conf import settings
from django.db import models
from django.utils import timezone

from core.models import AuditableModel, Hospital, Department


class TokenSequence(models.Model):
    """Daily token sequence per department."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE)
    department = models.ForeignKey(Department, on_delete=models.CASCADE)
    date = models.DateField(default=date.today)
    current_number = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'queue_token_sequences'
        unique_together = ['hospital', 'department', 'date']


class PatientToken(AuditableModel):
    """
    Patient queue token for real-time dashboard display.
    Daily tokens with department-specific sequencing.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='tokens'
    )
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tokens'
    )

    token_number = models.CharField(max_length=20)
    token_date = models.DateField(default=date.today)

    hospital = models.ForeignKey(Hospital, on_delete=models.PROTECT)
    department = models.ForeignKey(Department, on_delete=models.PROTECT)
    service = models.ForeignKey(
        'core.Service',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    priority = models.CharField(
        max_length=20,
        choices=[
            ('normal', 'Normal'),
            ('urgent', 'Urgent'),
            ('emergency', 'Emergency'),
            ('vip', 'VIP'),
        ],
        default='normal'
    )

    status = models.CharField(
        max_length=20,
        choices=[
            ('waiting', 'Waiting'),
            ('called', 'Called'),
            ('in_progress', 'In Progress'),
            ('completed', 'Completed'),
            ('no_show', 'No Show'),
            ('cancelled', 'Cancelled'),
        ],
        default='waiting'
    )

    issued_at = models.DateTimeField(auto_now_add=True)
    called_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    counter_number = models.CharField(max_length=20, blank=True)
    room_number = models.CharField(max_length=20, blank=True)

    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tokens'
    )

    class Meta:
        db_table = 'queue_patient_tokens'
        indexes = [
            models.Index(fields=['hospital', 'department', 'token_date']),
            models.Index(fields=['status']),
            models.Index(fields=['token_number']),
            models.Index(fields=['issued_at']),
            models.Index(fields=['priority']),
        ]
        ordering = ['priority', 'issued_at']

    def __str__(self):
        return f"{self.token_number} - {self.patient.full_name}"

    @classmethod
    def generate_token(cls, hospital, department, patient, priority='normal'):
        """Generate a new token for a patient."""
        today = date.today()

        sequence, created = TokenSequence.objects.get_or_create(
            hospital=hospital,
            department=department,
            date=today,
            defaults={'current_number': 0}
        )

        sequence.current_number += 1
        sequence.save()

        token_number = f"TKN-{department.code}-{sequence.current_number:04d}"

        token = cls.objects.create(
            patient=patient,
            hospital=hospital,
            department=department,
            token_number=token_number,
            token_date=today,
            priority=priority,
            status='waiting'
        )

        return token

    def call_token(self, staff, counter=None, room=None):
        """Call the token (display on dashboard)."""
        self.status = 'called'
        self.called_at = timezone.now()
        self.assigned_to = staff
        if counter:
            self.counter_number = counter
        if room:
            self.room_number = room
        self.save()

    def start_service(self):
        """Mark service as started."""
        self.status = 'in_progress'
        self.started_at = timezone.now()
        self.save()

    def complete_service(self):
        """Mark service as completed."""
        self.status = 'completed'
        self.completed_at = timezone.now()
        self.save()
