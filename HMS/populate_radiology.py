import os
import django
import uuid

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'hms.settings')
django.setup()

from scans.models import RadiologyProcedure

procedures = {
    'pet-ct': [
        ('PETCT01', 'Whole Body PET-CT'),
        ('PETCT02', 'Brain PET-CT'),
        ('PETCT03', 'Cardiac PET-CT'),
        ('PETCT04', 'Bone Scan PET-CT')
    ],
    'ct': [
        ('CT01', 'CT Head (Without Contrast)'),
        ('CT02', 'CT Head (With Contrast)'),
        ('CT03', 'CT Chest'),
        ('CT04', 'CT Abdomen & Pelvis'),
        ('CT05', 'CT Spine'),
        ('CT06', 'CT Angiography'),
        ('CT07', 'CT Guided Biopsy')
    ],
    'mri': [
        ('MRI01', 'MRI Brain'),
        ('MRI02', 'MRI Spine (Cervical)'),
        ('MRI03', 'MRI Spine (Lumbar)'),
        ('MRI04', 'MRI Knee'),
        ('MRI05', 'MRI Shoulder'),
        ('MRI06', 'MRI Cardiac'),
        ('MRI07', 'MRI Prostate')
    ],
    'xray': [
        ('XR01', 'Chest X-Ray (PA & Lateral)'),
        ('XR02', 'Abdomen X-Ray (Supine & Erect)'),
        ('XR03', 'Cervical Spine X-Ray'),
        ('XR04', 'Lumbar Spine X-Ray'),
        ('XR05', 'Hand X-Ray'),
        ('XR06', 'Foot X-Ray'),
        ('XR07', 'Knee X-Ray')
    ],
    'ultrasound': [
        ('US01', 'Abdominal Ultrasound'),
        ('US02', 'Pelvic Ultrasound (TV/TA)'),
        ('US03', 'Thyroid Ultrasound'),
        ('US04', 'Carotid Doppler'),
        ('US05', 'Venous Doppler (Legs)'),
        ('US06', 'Obstetric Ultrasound')
    ],
    'mammography': [
        ('MAM01', 'Screening Mammogram (Bilateral)'),
        ('MAM02', 'Diagnostic Mammogram (Unilateral)'),
        ('MAM03', 'Breast Ultrasound')
    ]
}

def populate():
    count = 0
    for modality_type, procs in procedures.items():
        for code, name in procs:
            obj, created = RadiologyProcedure.objects.get_or_create(
                code=code,
                defaults={
                    'name': name,
                    'modality_type': modality_type,
                    'is_active': True
                }
            )
            if created:
                count += 1
    print(f"Created {count} radiology procedures.")

if __name__ == '__main__':
    populate()
