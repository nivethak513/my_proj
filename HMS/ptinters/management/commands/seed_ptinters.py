import random
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from labels.models import LabelTemplate
from ptinters.models import Printer, PrintJob, PrintLog


class Command(BaseCommand):
    help = 'Seed mock data for ptinters (printers, labels, jobs, logs).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Create mock data even if tables already have records.',
        )

    def handle(self, *args, **options):
        force = options['force']
        User = get_user_model()
        user = User.objects.first()

        if not user:
            self.stdout.write(self.style.WARNING('No users found. Seed skipped.'))
            return

        if Printer.objects.exists() and LabelTemplate.objects.exists() and PrintJob.objects.exists() and PrintLog.objects.exists() and not force:
            self.stdout.write(self.style.WARNING('Mock data already exists. Use --force to add more.'))
            return

        printers = []
        if force or not Printer.objects.exists():
            printer_specs = [
                ('Lab Zebra 01', 'Zebra ZD621', '192.168.1.101', '9100'),
                ('Reception Labeler', 'Zebra GX430t', '192.168.1.102', '9100'),
                ('Ward Printer', 'Generic TSPL', '192.168.1.103', '9100'),
            ]
            for name, model, ip, port in printer_specs:
                printers.append(Printer.objects.create(
                    name=name,
                    model=model,
                    ip_address=ip,
                    port=port,
                    status='active',
                    supported_formats=['ZPL', 'TSPL'],
                    user=user,
                    created_by=user,
                    modified_by=user,
                ))

        labels = []
        if force or not LabelTemplate.objects.exists():
            template_data = {
                'width': 25,
                'height': 69,
                'labelsPerRow': 1,
                'orientation': 'portrait',
                'density': 10,
                'speed': 1,
                'direction': 0,
                'codepage': 'UTF-8',
                'elements': [
                    {'type': 'text', 'x': 10, 'y': 10, 'text': 'Patient'},
                    {'type': 'barcode', 'x': 10, 'y': 25, 'value': '{{barcode_id}}'},
                ],
            }

            base_templates = [
                ('Patient Wristband', 'Default patient identification label'),
                ('Specimen Tube', 'Specimen label with barcode'),
                ('Lab Sample', 'Lab sample tracking label'),
                ('Radiology Order', 'Radiology order label'),
                ('Pharmacy Pack', 'Medication pack label'),
                ('Inpatient File', 'Inpatient file label'),
                ('Outpatient File', 'Outpatient file label'),
                ('Emergency Tag', 'Emergency triage tag'),
                ('Blood Bank', 'Blood bank specimen label'),
                ('Surgery Pack', 'Surgery pack label'),
                ('ICU Wristband', 'ICU patient label'),
                ('OPD Slip', 'OPD slip label'),
                ('Billing Copy', 'Billing label copy'),
                ('Ward Transfer', 'Ward transfer label'),
                ('Lab Priority', 'Priority lab label'),
                ('Radiology Film', 'Radiology film label'),
                ('Diet Order', 'Diet order label'),
                ('Sterile Kit', 'Sterile kit label'),
                ('Discharge File', 'Discharge file label'),
            ]

            for idx, (name, desc) in enumerate(base_templates):
                data = {
                    **template_data,
                    'width': 25 + (idx % 3) * 5,
                    'height': 50 + (idx % 4) * 5,
                    'elements': [
                        {'type': 'text', 'x': 8, 'y': 8, 'text': name},
                        {'type': 'barcode', 'x': 8, 'y': 22, 'value': '{{barcode_id}}'},
                    ],
                }
                labels.append(LabelTemplate.objects.create(
                    name=name,
                    description=desc,
                    template_data=data,
                    user=user,
                    created_by=user,
                    modified_by=user,
                ))

        printers = printers or list(Printer.objects.all()[:3])
        labels = labels or list(LabelTemplate.objects.all()[:3])

        if force or not PrintJob.objects.exists():
            for i in range(6):
                printer = random.choice(printers) if printers else None
                label = random.choice(labels) if labels else None
                job = PrintJob.objects.create(
                    printer=printer,
                    label=label,
                    job_data={
                        'sample': f'JOB-{i + 1}',
                        'patient_name': 'Demo Patient',
                    },
                    status=random.choice(['pending', 'printing', 'completed', 'failed']),
                    copies=random.choice([1, 2, 3]),
                    user=user,
                )
                if job.status == 'completed':
                    job.completed_at = timezone.now()
                    job.save(update_fields=['completed_at'])

        if force or not PrintLog.objects.exists():
            jobs = list(PrintJob.objects.all()[:5])
            for i, job in enumerate(jobs):
                PrintLog.objects.create(
                    job=job,
                    printer=job.printer,
                    log_level=random.choice(['info', 'warning', 'error']),
                    message=f'Log entry {i + 1} for {job.job_id}',
                    details={'status': job.status},
                    source='ptinters-seed',
                    recorded_at=timezone.now(),
                )

        self.stdout.write(self.style.SUCCESS('Mock ptinters data seeded.'))
