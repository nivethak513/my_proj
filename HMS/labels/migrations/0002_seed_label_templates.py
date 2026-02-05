"""
Data migration to seed the database with label templates.
This ensures all label template data is database-driven, not hardcoded.
"""
from django.db import migrations
import uuid


def seed_label_templates(apps, schema_editor):
    """Create initial label templates in the database."""
    LabelTemplate = apps.get_model('labels', 'LabelTemplate')
    
    templates_data = [
        {
            'name': 'Patient Wristband',
            'description': 'Standard patient identification wristband',
            'template_data': {
                'width': 25,
                'height': 69,
                'orientation': 'portrait',
                'labelsPerRow': 1,
                'density': 10,
                'speed': 1,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'Patient Name', 'x': 2, 'y': 2, 'width': 20, 'height': 4, 'fontSize': 3, 'rotation': 0},
                    {'id': 'e2', 'type': 'barcode', 'value': 'MRN', 'x': 2, 'y': 8, 'width': 20, 'height': 10, 'fontSize': 2, 'rotation': 0},
                    {'id': 'e3', 'type': 'text', 'value': 'DOB', 'x': 2, 'y': 20, 'width': 20, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'date', 'value': '', 'x': 2, 'y': 25, 'width': 15, 'height': 3, 'fontSize': 2, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Specimen Label',
            'description': 'Laboratory specimen identification label',
            'template_data': {
                'width': 50,
                'height': 25,
                'orientation': 'landscape',
                'labelsPerRow': 2,
                'density': 10,
                'speed': 2,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'Sample ID', 'x': 2, 'y': 2, 'width': 25, 'height': 4, 'fontSize': 3, 'rotation': 0},
                    {'id': 'e2', 'type': 'barcode', 'value': 'SAMPLE_BARCODE', 'x': 2, 'y': 8, 'width': 30, 'height': 8, 'fontSize': 2, 'rotation': 0},
                    {'id': 'e3', 'type': 'qrcode', 'value': 'https://hms.local/sample/', 'x': 35, 'y': 2, 'width': 12, 'height': 12, 'fontSize': 0, 'rotation': 0},
                    {'id': 'e4', 'type': 'date', 'value': '', 'x': 2, 'y': 18, 'width': 20, 'height': 3, 'fontSize': 2, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Medication Label',
            'description': 'Pharmacy medication label',
            'template_data': {
                'width': 60,
                'height': 30,
                'orientation': 'landscape',
                'labelsPerRow': 1,
                'density': 12,
                'speed': 2,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'MEDICATION NAME', 'x': 2, 'y': 2, 'width': 40, 'height': 5, 'fontSize': 4, 'rotation': 0},
                    {'id': 'e2', 'type': 'text', 'value': 'Dosage: 500mg', 'x': 2, 'y': 8, 'width': 30, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e3', 'type': 'text', 'value': 'Patient:', 'x': 2, 'y': 12, 'width': 35, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'barcode', 'value': 'RX_NUMBER', 'x': 2, 'y': 18, 'width': 35, 'height': 8, 'fontSize': 2, 'rotation': 0},
                    {'id': 'e5', 'type': 'text', 'value': 'Exp:', 'x': 40, 'y': 18, 'width': 18, 'height': 3, 'fontSize': 2, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Blood Bag Label',
            'description': 'Blood bank product identification',
            'template_data': {
                'width': 70,
                'height': 50,
                'orientation': 'landscape',
                'labelsPerRow': 1,
                'density': 10,
                'speed': 1,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'BLOOD PRODUCT', 'x': 2, 'y': 2, 'width': 40, 'height': 6, 'fontSize': 5, 'rotation': 0},
                    {'id': 'e2', 'type': 'text', 'value': 'Type: O+', 'x': 2, 'y': 10, 'width': 20, 'height': 5, 'fontSize': 4, 'rotation': 0},
                    {'id': 'e3', 'type': 'barcode', 'value': 'DONATION_ID', 'x': 2, 'y': 18, 'width': 40, 'height': 12, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'text', 'value': 'Collected:', 'x': 2, 'y': 32, 'width': 30, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e5', 'type': 'text', 'value': 'Expires:', 'x': 2, 'y': 36, 'width': 30, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e6', 'type': 'qrcode', 'value': 'BLOOD_UNIT_QR', 'x': 50, 'y': 5, 'width': 18, 'height': 18, 'fontSize': 0, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Equipment Tag',
            'description': 'Medical equipment identification tag',
            'template_data': {
                'width': 40,
                'height': 20,
                'orientation': 'landscape',
                'labelsPerRow': 2,
                'density': 8,
                'speed': 2,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': False,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'EQUIPMENT ID', 'x': 2, 'y': 2, 'width': 25, 'height': 4, 'fontSize': 3, 'rotation': 0},
                    {'id': 'e2', 'type': 'barcode', 'value': 'ASSET_CODE', 'x': 2, 'y': 8, 'width': 25, 'height': 8, 'fontSize': 2, 'rotation': 0},
                    {'id': 'e3', 'type': 'qrcode', 'value': 'ASSET_QR', 'x': 28, 'y': 2, 'width': 10, 'height': 10, 'fontSize': 0, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Radiology Film Label',
            'description': 'X-ray and imaging film identification',
            'template_data': {
                'width': 35,
                'height': 15,
                'orientation': 'landscape',
                'labelsPerRow': 3,
                'density': 10,
                'speed': 2,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'Patient Name', 'x': 1, 'y': 1, 'width': 20, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e2', 'type': 'text', 'value': 'Study:', 'x': 1, 'y': 5, 'width': 18, 'height': 2.5, 'fontSize': 2, 'rotation': 0},
                    {'id': 'e3', 'type': 'barcode', 'value': 'ACCESSION', 'x': 1, 'y': 9, 'width': 20, 'height': 5, 'fontSize': 1.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'date', 'value': '', 'x': 22, 'y': 1, 'width': 12, 'height': 2, 'fontSize': 1.5, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Pathology Slide',
            'description': 'Histology and cytology slide label',
            'template_data': {
                'width': 25,
                'height': 75,
                'orientation': 'portrait',
                'labelsPerRow': 1,
                'density': 12,
                'speed': 1,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'Case #', 'x': 1, 'y': 2, 'width': 22, 'height': 4, 'fontSize': 3, 'rotation': 0},
                    {'id': 'e2', 'type': 'barcode', 'value': 'SLIDE_ID', 'x': 1, 'y': 8, 'width': 22, 'height': 15, 'fontSize': 2, 'rotation': 0},
                    {'id': 'e3', 'type': 'text', 'value': 'Block:', 'x': 1, 'y': 25, 'width': 22, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'text', 'value': 'Stain:', 'x': 1, 'y': 30, 'width': 22, 'height': 3, 'fontSize': 2.5, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Discharge Summary',
            'description': 'Patient discharge document label',
            'template_data': {
                'width': 100,
                'height': 30,
                'orientation': 'landscape',
                'labelsPerRow': 1,
                'density': 8,
                'speed': 3,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'DISCHARGE SUMMARY', 'x': 2, 'y': 2, 'width': 50, 'height': 5, 'fontSize': 4, 'rotation': 0},
                    {'id': 'e2', 'type': 'text', 'value': 'Patient:', 'x': 2, 'y': 9, 'width': 45, 'height': 4, 'fontSize': 3, 'rotation': 0},
                    {'id': 'e3', 'type': 'text', 'value': 'MRN:', 'x': 2, 'y': 15, 'width': 25, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'text', 'value': 'Admission:', 'x': 2, 'y': 20, 'width': 30, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e5', 'type': 'text', 'value': 'Discharge:', 'x': 35, 'y': 20, 'width': 30, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e6', 'type': 'barcode', 'value': 'VISIT_ID', 'x': 70, 'y': 5, 'width': 28, 'height': 12, 'fontSize': 2, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'IV Bag Label',
            'description': 'Intravenous fluid bag identification',
            'template_data': {
                'width': 80,
                'height': 40,
                'orientation': 'landscape',
                'labelsPerRow': 1,
                'density': 10,
                'speed': 2,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'IV MEDICATION', 'x': 2, 'y': 2, 'width': 45, 'height': 5, 'fontSize': 4, 'rotation': 0},
                    {'id': 'e2', 'type': 'text', 'value': 'Patient:', 'x': 2, 'y': 9, 'width': 40, 'height': 4, 'fontSize': 3, 'rotation': 0},
                    {'id': 'e3', 'type': 'text', 'value': 'Contents:', 'x': 2, 'y': 15, 'width': 50, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'text', 'value': 'Rate:', 'x': 2, 'y': 20, 'width': 25, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e5', 'type': 'barcode', 'value': 'IV_ORDER_ID', 'x': 2, 'y': 26, 'width': 40, 'height': 10, 'fontSize': 2, 'rotation': 0},
                    {'id': 'e6', 'type': 'qrcode', 'value': 'IV_VERIFY_QR', 'x': 55, 'y': 5, 'width': 20, 'height': 20, 'fontSize': 0, 'rotation': 0}
                ]
            }
        },
        {
            'name': 'Newborn ID Band',
            'description': 'Newborn infant identification wristband',
            'template_data': {
                'width': 20,
                'height': 60,
                'orientation': 'portrait',
                'labelsPerRow': 1,
                'density': 12,
                'speed': 1,
                'direction': 0,
                'codepage': 'UTF-8',
                'isActive': True,
                'elements': [
                    {'id': 'e1', 'type': 'text', 'value': 'BABY', 'x': 1, 'y': 2, 'width': 18, 'height': 4, 'fontSize': 3.5, 'rotation': 0},
                    {'id': 'e2', 'type': 'text', 'value': 'Mother:', 'x': 1, 'y': 8, 'width': 18, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e3', 'type': 'text', 'value': 'DOB:', 'x': 1, 'y': 13, 'width': 18, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e4', 'type': 'text', 'value': 'Time:', 'x': 1, 'y': 18, 'width': 18, 'height': 3, 'fontSize': 2.5, 'rotation': 0},
                    {'id': 'e5', 'type': 'barcode', 'value': 'BABY_MRN', 'x': 1, 'y': 24, 'width': 18, 'height': 12, 'fontSize': 2, 'rotation': 0}
                ]
            }
        }
    ]
    
    # Only create templates that don't already exist (by name)
    existing_names = set(LabelTemplate.objects.values_list('name', flat=True))
    
    for template_data in templates_data:
        if template_data['name'] not in existing_names:
            LabelTemplate.objects.create(
                id=uuid.uuid4(),
                name=template_data['name'],
                description=template_data['description'],
                template_data=template_data['template_data']
            )


def reverse_seed(apps, schema_editor):
    """Remove seeded templates (optional - keeps user-created ones)."""
    LabelTemplate = apps.get_model('labels', 'LabelTemplate')
    seeded_names = [
        'Patient Wristband', 'Specimen Label', 'Medication Label',
        'Blood Bag Label', 'Equipment Tag', 'Radiology Film Label',
        'Pathology Slide', 'Discharge Summary', 'IV Bag Label', 'Newborn ID Band'
    ]
    LabelTemplate.objects.filter(name__in=seeded_names).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('labels', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(seed_label_templates, reverse_seed),
    ]
