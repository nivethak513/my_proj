"""
Management command to seed appointment schedule settings and mock appointments for testing.
Run: python manage.py seed_appointments
"""
import uuid
from datetime import datetime, timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from appointments.models import Appointment, AppointmentScheduleSettings
from core.models import Hospital, Department
from patients.models import Patient


class Command(BaseCommand):
    help = 'Seed appointment schedule settings (if missing) and mock appointments for different patients'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Create mock appointments even if some already exist',
        )

    def handle(self, *args, **options):
        force = options.get('force', False)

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
            self.stdout.write(self.style.SUCCESS('Created global appointment schedule settings.'))
        else:
            self.stdout.write('Appointment schedule settings already exist.')

        # 2. Require hospital and department
        hospital = Hospital.objects.filter(is_deleted=False).first()
        department = Department.objects.filter(is_deleted=False).first()
        if not hospital:
            self.stdout.write(self.style.WARNING('No hospital found. Create a hospital in Admin first.'))
            return
        if not department:
            self.stdout.write(self.style.WARNING('No department found. Create a department in Admin first.'))
            return

        department = Department.objects.filter(is_deleted=False, hospital=hospital).first() or department
        departments = list(Department.objects.filter(is_deleted=False, hospital=hospital)[:3])
        if not departments:
            departments = [department]

        patients = list(Patient.objects.filter(is_deleted=False, is_current=True).order_by('created_at')[:8])
        if not patients:
            self.stdout.write(self.style.WARNING('No patients found. Create patients first, then run this again.'))
            return

        from core.models import User
        first_user = User.objects.filter(is_active=True).first()

        if not force and (Appointment.objects.filter(reason='Follow-up').exists() or
                          Appointment.objects.filter(reason='Mock seed').exists()):
            self.stdout.write('Mock appointments already exist. Use --force to add more.')
            return

        base_date = timezone.now().date()

        def dt(hour, minute, day_offset=0):
            d = base_date + timedelta(days=day_offset)
            return timezone.make_aware(datetime(d.year, d.month, d.day, hour, minute, 0))

        data = [
            {'patient': patients[0], 'start': dt(9, 0), 'end': dt(9, 30), 'status': 'scheduled', 'reason': 'Follow-up', 'notes': 'Mock seed'},
            {'patient': patients[0], 'start': dt(10, 0), 'end': dt(10, 30), 'status': 'completed', 'reason': 'Check-up', 'notes': 'Mock seed'},
            {'patient': patients[1] if len(patients) > 1 else patients[0], 'start': dt(11, 0), 'end': dt(11, 30), 'status': 'scheduled', 'reason': 'Consultation', 'notes': 'Mock seed'},
            {'patient': None, 'start': dt(12, 0), 'end': dt(13, 0), 'status': 'blocked', 'reason': 'Lunch break', 'notes': 'Mock seed'},
            {'patient': patients[2] if len(patients) > 2 else patients[0], 'start': dt(14, 0), 'end': dt(14, 30), 'status': 'scheduled', 'reason': 'Vaccination', 'notes': 'Mock seed'},
            {'patient': patients[3] if len(patients) > 3 else patients[0], 'start': dt(15, 30), 'end': dt(16, 0), 'status': 'scheduled', 'reason': 'Blood draw', 'notes': 'Mock seed'},
            {'patient': patients[0], 'start': dt(8, 30, 1), 'end': dt(9, 0, 1), 'status': 'scheduled', 'reason': 'Mock seed', 'notes': ''},
            {'patient': patients[1] if len(patients) > 1 else patients[0], 'start': dt(10, 0, 1), 'end': dt(10, 30, 1), 'status': 'scheduled', 'reason': 'Mock seed', 'notes': ''},
            {'patient': None, 'start': dt(12, 0, 1), 'end': dt(13, 0, 1), 'status': 'blocked', 'reason': 'Staff meeting', 'notes': 'Mock seed'},
            {'patient': patients[0], 'start': dt(9, 0, -1), 'end': dt(9, 30, -1), 'status': 'completed', 'reason': 'Mock seed', 'notes': ''},
            {'patient': patients[1] if len(patients) > 1 else patients[0], 'start': dt(11, 0, -1), 'end': dt(11, 30, -1), 'status': 'cancelled', 'reason': 'Mock seed', 'notes': 'Patient cancelled'},
        ]
        if len(departments) > 1:
            data.append({'patient': patients[0], 'start': dt(14, 0), 'end': dt(14, 30), 'status': 'scheduled', 'reason': 'Specialist referral', 'notes': 'Mock seed', 'department': departments[1]})

        created = 0
        for item in data:
            dept = item.get('department', departments[0])
            _, was_created = Appointment.objects.get_or_create(
                hospital=hospital,
                department=dept,
                start_time=item['start'],
                end_time=item['end'],
                defaults={
                    'id': uuid.uuid4(),
                    'patient': item['patient'],
                    'assigned_to': first_user,
                    'status': item['status'],
                    'reason': item['reason'],
                    'notes': item.get('notes', ''),
                    'created_by': first_user,
                    'updated_by': first_user,
                }
            )
            if was_created:
                created += 1

        self.stdout.write(self.style.SUCCESS('Created %s mock appointment(s). Open /appointments/ to see the calendar.' % created))
