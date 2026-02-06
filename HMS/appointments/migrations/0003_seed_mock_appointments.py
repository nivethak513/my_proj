"""
Data migration: seed global schedule settings (if missing) and mock appointments
for testing different patients and statuses.
"""
import uuid
from datetime import datetime, timedelta

from django.db import migrations
from django.utils import timezone


def seed_mock_data(apps, schema_editor):
    Appointment = apps.get_model('appointments', 'Appointment')
    AppointmentScheduleSettings = apps.get_model('appointments', 'AppointmentScheduleSettings')
    Hospital = apps.get_model('core', 'Hospital')
    Department = apps.get_model('core', 'Department')
    Patient = apps.get_model('patients', 'Patient')
    User = apps.get_model('core', 'User')

    # 1. Global schedule settings if none exist
    if not AppointmentScheduleSettings.objects.filter(is_active=True).exists():
        AppointmentScheduleSettings.objects.create(
            id=uuid.uuid4(),
            name='Global default',
            hospital=None,
            slot_duration_minutes=30,
            day_start_hour=8,
            day_end_hour=18,
            is_active=True,
        )

    # 2. Require at least one hospital and one department
    hospital = Hospital.objects.filter(is_deleted=False).first()
    department = Department.objects.filter(is_deleted=False).first()
    if not hospital or not department:
        return

    # Use same hospital for department if department belongs to another hospital
    department = Department.objects.filter(is_deleted=False, hospital=hospital).first() or department
    departments = list(Department.objects.filter(is_deleted=False, hospital=hospital)[:3])
    if not departments:
        departments = [department]

    # Current patients (limit for mock data)
    patients = list(Patient.objects.filter(is_deleted=False, is_current=True).order_by('created_at')[:8])
    first_user = User.objects.filter(is_active=True).first()

    # If we already have seed appointments (optional: skip if you want to re-run)
    if Appointment.objects.filter(reason='Follow-up').exists() or Appointment.objects.filter(reason='Mock seed').exists():
        return

    tz = timezone.get_current_timezone() if timezone.get_current_timezone() else timezone.utc
    base_date = timezone.now().date()

    def dt(hour, minute, day_offset=0):
        d = base_date + timedelta(days=day_offset)
        return timezone.make_aware(datetime(d.year, d.month, d.day, hour, minute, 0), tz)

    appointments_data = []

    # Today: mix of scheduled, completed, blocked
    if patients:
        appointments_data.extend([
            {
                'patient': patients[0],
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(9, 0),
                'end_time': dt(9, 30),
                'status': 'scheduled',
                'reason': 'Follow-up',
                'notes': 'Mock seed',
            },
            {
                'patient': patients[0] if len(patients) > 0 else None,
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(10, 0),
                'end_time': dt(10, 30),
                'status': 'completed',
                'reason': 'Check-up',
                'notes': 'Mock seed',
            },
            {
                'patient': patients[1] if len(patients) > 1 else patients[0],
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(11, 0),
                'end_time': dt(11, 30),
                'status': 'scheduled',
                'reason': 'Consultation',
                'notes': 'Mock seed',
            },
            {
                'patient': None,
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(12, 0),
                'end_time': dt(13, 0),
                'status': 'blocked',
                'reason': 'Lunch break',
                'notes': 'Mock seed',
            },
            {
                'patient': patients[2] if len(patients) > 2 else (patients[1] if len(patients) > 1 else patients[0]),
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(14, 0),
                'end_time': dt(14, 30),
                'status': 'scheduled',
                'reason': 'Vaccination',
                'notes': 'Mock seed',
            },
            {
                'patient': patients[3] if len(patients) > 3 else patients[0],
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(15, 30),
                'end_time': dt(16, 0),
                'status': 'scheduled',
                'reason': 'Blood draw',
                'notes': 'Mock seed',
            },
        ])

    # Tomorrow
    if patients:
        appointments_data.extend([
            {
                'patient': patients[0],
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(8, 30, 1),
                'end_time': dt(9, 0, 1),
                'status': 'scheduled',
                'reason': 'Mock seed',
                'notes': '',
            },
            {
                'patient': patients[1] if len(patients) > 1 else patients[0],
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(10, 0, 1),
                'end_time': dt(10, 30, 1),
                'status': 'scheduled',
                'reason': 'Mock seed',
                'notes': '',
            },
            {
                'patient': None,
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(12, 0, 1),
                'end_time': dt(13, 0, 1),
                'status': 'blocked',
                'reason': 'Staff meeting',
                'notes': 'Mock seed',
            },
        ])

    # Yesterday: completed and one cancelled
    if patients:
        appointments_data.extend([
            {
                'patient': patients[0],
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(9, 0, -1),
                'end_time': dt(9, 30, -1),
                'status': 'completed',
                'reason': 'Mock seed',
                'notes': '',
            },
            {
                'patient': patients[1] if len(patients) > 1 else patients[0],
                'hospital': hospital,
                'department': departments[0],
                'start_time': dt(11, 0, -1),
                'end_time': dt(11, 30, -1),
                'status': 'cancelled',
                'reason': 'Mock seed',
                'notes': 'Patient cancelled',
            },
        ])

    # Second department if available
    if len(departments) > 1 and patients:
        appointments_data.extend([
            {
                'patient': patients[0],
                'hospital': hospital,
                'department': departments[1],
                'start_time': dt(14, 0),
                'end_time': dt(14, 30),
                'status': 'scheduled',
                'reason': 'Specialist referral',
                'notes': 'Mock seed',
            },
        ])

    for data in appointments_data:
        Appointment.objects.create(
            id=uuid.uuid4(),
            patient=data['patient'],
            hospital=data['hospital'],
            department=data['department'],
            assigned_to=first_user,
            start_time=data['start_time'],
            end_time=data['end_time'],
            status=data['status'],
            reason=data['reason'],
            notes=data.get('notes', ''),
            created_by=first_user,
            updated_by=first_user,
        )


def reverse_seed(apps, schema_editor):
    """Remove mock appointments and optional schedule settings created by seed."""
    from django.db.models import Q
    Appointment = apps.get_model('appointments', 'Appointment')
    AppointmentScheduleSettings = apps.get_model('appointments', 'AppointmentScheduleSettings')
    Appointment.objects.filter(Q(notes='Mock seed') | Q(reason='Mock seed')).delete()
    AppointmentScheduleSettings.objects.filter(name='Global default', hospital__isnull=True).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('appointments', '0002_add_schedule_settings'),
        ('core', '0007_add_visit_number_settings'),
        ('patients', '0002_remove_discharge_deleted_by_and_more'),
    ]

    operations = [
        migrations.RunPython(seed_mock_data, reverse_seed),
    ]
