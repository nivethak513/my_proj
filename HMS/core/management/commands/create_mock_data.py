"""
Management command to populate the database with realistic mock data.
"""

import random
import uuid
from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import Hospital, Department, Ward, Bed, User, UserRole
from patients.models import Patient
from visits.models import Visit
from queue_app.models import PatientToken
from scans.models import ImagingModality, RadiologyOrder
from billing.models import Invoice, Charge, Payment
from laboratory.models import SampleType, Sample, TestCatalog, LabOrder
from core.models import Service
from clinical.models import (
    ClinicalNote,
    Diagnosis,
    Medication,
    MedicationOrder,
    PatientDiagnosis,
    PatientProcedure,
    Procedure,
    VitalSign,
)



class Command(BaseCommand):
    help = 'Populate database with realistic mock data for HMS'

    # Indian names for realistic data
    FIRST_NAMES_MALE = [
        'Rajesh', 'Suresh', 'Amit', 'Vijay', 'Arun', 'Sanjay', 'Rahul', 'Deepak',
        'Manoj', 'Rakesh', 'Ashok', 'Vinod', 'Ramesh', 'Sunil', 'Prakash', 'Hari',
        'Ganesh', 'Mohan', 'Krishna', 'Ravi', 'Ajay', 'Nitin', 'Pradeep', 'Naveen',
        'Vivek', 'Anand', 'Sachin', 'Rohit', 'Vikram', 'Kiran'
    ]
    
    FIRST_NAMES_FEMALE = [
        'Priya', 'Sunita', 'Anita', 'Kavita', 'Meera', 'Lakshmi', 'Radha', 'Sita',
        'Rani', 'Geeta', 'Nisha', 'Pooja', 'Sneha', 'Divya', 'Neha', 'Shweta',
        'Anjali', 'Rekha', 'Sarita', 'Usha', 'Kalpana', 'Rashmi', 'Swati', 'Deepa',
        'Preeti', 'Jyoti', 'Smita', 'Archana', 'Vandana', 'Pallavi'
    ]
    
    LAST_NAMES = [
        'Sharma', 'Verma', 'Gupta', 'Singh', 'Kumar', 'Pandey', 'Mishra', 'Joshi',
        'Patel', 'Rao', 'Reddy', 'Nair', 'Menon', 'Pillai', 'Iyer', 'Iyengar',
        'Shah', 'Mehta', 'Desai', 'Jain', 'Agarwal', 'Bansal', 'Malhotra', 'Kapoor',
        'Saxena', 'Tiwari', 'Dubey', 'Srivastava', 'Tripathi', 'Chauhan'
    ]
    
    STREETS = [
        'MG Road', 'Gandhi Nagar', 'Nehru Street', 'Patel Colony', 'Shastri Nagar',
        'Rajendra Marg', 'Civil Lines', 'Station Road', 'Market Road', 'Temple Street',
        'Lake View Colony', 'Green Park', 'Sector 15', 'Block A', 'Phase 2'
    ]
    
    CITIES = [
        ('Mumbai', 'Maharashtra', '400001'),
        ('Delhi', 'Delhi', '110001'),
        ('Bangalore', 'Karnataka', '560001'),
        ('Chennai', 'Tamil Nadu', '600001'),
        ('Hyderabad', 'Telangana', '500001'),
        ('Pune', 'Maharashtra', '411001'),
        ('Ahmedabad', 'Gujarat', '380001'),
        ('Jaipur', 'Rajasthan', '302001'),
        ('Lucknow', 'Uttar Pradesh', '226001'),
        ('Kolkata', 'West Bengal', '700001'),
    ]
    
    CHIEF_COMPLAINTS = [
        'Fever and body ache for 3 days',
        'Persistent cough and cold',
        'Chest pain and shortness of breath',
        'Abdominal pain and nausea',
        'Headache and dizziness',
        'Joint pain and swelling',
        'Skin rash and itching',
        'Back pain radiating to legs',
        'Difficulty in breathing',
        'High blood pressure symptoms',
        'Diabetes follow-up',
        'General weakness and fatigue',
        'Eye pain and blurred vision',
        'Ear pain and discharge',
        'Throat pain and difficulty swallowing',
    ]

    def handle(self, *args, **options):
        self.stdout.write('Creating mock data...')
        
        # Create Hospital
        hospital = self.create_hospital()
        
        # Create Departments
        departments = self.create_departments(hospital)
        
        # Create Wards and Beds
        self.create_wards_and_beds(departments)
        
        # Create Staff Users
        self.create_staff(hospital, departments)
        
        # Create Imaging Modalities
        modalities = self.create_modalities(departments)
        
        # Create Patients
        patients = self.create_patients(hospital)
        
        # Create Visits and Tokens
        visits = self.create_visits(patients, departments, hospital)
        
        # Create Radiology Orders (Scans)
        if visits:
            self.create_radiology_orders(visits, modalities, hospital)

        # Create Clinical Master Data & Records
        if visits:
            diagnoses, procedures, medications = self.create_clinical_master_data()
            self.create_clinical_records(visits, diagnoses, procedures, medications)

        # Create Queue Tokens
        if patients and departments:
            self.create_queue_tokens(patients, departments, hospital)

        # Create Laboratory Data
        if visits:
            self.create_laboratory_data(visits, hospital, departments)

        # Create Billing Data
        if visits:
            self.create_billing_data(visits, hospital, departments)
        
        self.stdout.write(self.style.SUCCESS('Successfully created mock data!'))

    def create_hospital(self):
        hospital, created = Hospital.objects.get_or_create(
            code='HMS001',
            defaults={
                'name': 'City General Hospital',
                'address': '123 Healthcare Boulevard, Medical District',
                'city': 'Mumbai',
                'state': 'Maharashtra',
                'postal_code': '400001',
                'country': 'India',
                'phone': '+91-22-12345678',
                'email': 'info@citygeneralhospital.com',
                'license_number': 'MH/HOS/2020/12345',
                'is_active': True,
            }
        )
        if created:
            self.stdout.write(f'  Created hospital: {hospital.name}')
        return hospital

    def create_departments(self, hospital):
        dept_data = [
            ('OPD', 'OPD', 'Outpatient Department - General consultations', 'clinical'),
            ('EMERG', 'Emergency', 'Emergency and trauma care', 'emergency'),
            ('CARD', 'Cardiology', 'Heart and cardiovascular care', 'clinical'),
            ('ORTH', 'Orthopedics', 'Bone and joint care', 'clinical'),
            ('PEDIA', 'Pediatrics', 'Child healthcare', 'clinical'),
            ('GYNE', 'Gynecology', 'Women health and obstetrics', 'clinical'),
            ('NEURO', 'Neurology', 'Brain and nervous system', 'clinical'),
            ('DERM', 'Dermatology', 'Skin care', 'clinical'),
            ('ENT', 'ENT', 'Ear, Nose, and Throat', 'clinical'),
            ('OPHTH', 'Ophthalmology', 'Eye care', 'clinical'),
            ('RAD', 'Radiology', 'Imaging and diagnostics', 'radiology'),
            ('PATH', 'Pathology', 'Laboratory services', 'laboratory'),
        ]
        
        departments = []
        for code, name, desc, dept_type in dept_data:
            dept, created = Department.objects.get_or_create(
                code=code,
                hospital=hospital,
                defaults={
                    'name': name,
                    'description': desc,
                    'department_type': dept_type,
                    'is_active': True,
                }
            )
            departments.append(dept)
            if created:
                self.stdout.write(f'  Created department: {name}')
        
        return departments

    def create_wards_and_beds(self, departments):
        ward_data = [
            ('GEN-M', 'General Ward - Male', 'general', 20),
            ('GEN-F', 'General Ward - Female', 'general', 20),
            ('ICU', 'Intensive Care Unit', 'icu', 10),
            ('PICU', 'Pediatric ICU', 'picu', 6),
            ('CCU', 'Cardiac Care Unit', 'icu', 8),
            ('PRIV-A', 'Private Ward A', 'private', 15),
            ('PRIV-B', 'Private Ward B', 'private', 15),
            ('SEMI', 'Semi-Private Ward', 'semi_private', 20),
        ]
        
        for code, name, ward_type, capacity in ward_data:
            dept = random.choice(departments[:5])  # Assign to clinical departments
            ward, created = Ward.objects.get_or_create(
                code=code,
                department=dept,
                defaults={
                    'name': name,
                    'ward_type': ward_type,
                    'capacity': capacity,
                    'is_active': True,
                }
            )
            
            if created:
                self.stdout.write(f'  Created ward: {name}')
                # Create beds for this ward
                for i in range(1, capacity + 1):
                    bed_code = f'{code}-{i:02d}'
                    Bed.objects.get_or_create(
                        bed_number=bed_code,
                        ward=ward,
                        defaults={
                            'bed_type': 'standard' if ward_type == 'general' else 'electric',
                            'status': 'available',
                            'is_active': True,
                        }
                    )

    def create_staff(self, hospital, departments):
        staff_data = [
            ('dr.rajesh.sharma@hospital.com', 'Dr. Rajesh', 'Sharma', UserRole.DOCTOR, 'EMP001'),
            ('dr.priya.patel@hospital.com', 'Dr. Priya', 'Patel', UserRole.DOCTOR, 'EMP002'),
            ('dr.amit.kumar@hospital.com', 'Dr. Amit', 'Kumar', UserRole.DOCTOR, 'EMP003'),
            ('nurse.sunita@hospital.com', 'Sunita', 'Verma', UserRole.NURSE, 'EMP004'),
            ('nurse.meera@hospital.com', 'Meera', 'Singh', UserRole.NURSE, 'EMP005'),
            ('lab.ashok@hospital.com', 'Ashok', 'Gupta', UserRole.LAB_TECHNICIAN, 'EMP006'),
            ('radio.vinod@hospital.com', 'Vinod', 'Mishra', UserRole.RADIOLOGIST, 'EMP007'),
            ('reception.nisha@hospital.com', 'Nisha', 'Joshi', UserRole.RECEPTIONIST, 'EMP008'),
            ('billing.rakesh@hospital.com', 'Rakesh', 'Pandey', UserRole.BILLING, 'EMP009'),
        ]
        
        for email, first, last, role, emp_id in staff_data:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    'first_name': first,
                    'last_name': last,
                    'role': role,
                    'employee_id': emp_id,
                    'hospital': hospital,
                    'department': random.choice(departments),
                    'phone': f'+91-98{random.randint(10000000, 99999999)}',
                    'is_active': True,
                }
            )
            if created:
                user.set_password('password123')
                user.save()
                self.stdout.write(f'  Created staff: {first} {last} ({role})')
        self.staff_users = list(User.objects.filter(is_active=True, hospital=hospital))
        self.doctors = [u for u in self.staff_users if u.role == UserRole.DOCTOR]
        self.nurses = [u for u in self.staff_users if u.role == UserRole.NURSE]

    def create_patients(self, hospital):
        patients = []
        
        for i in range(50):  # Create 50 patients
            gender = random.choice(['male', 'female'])
            if gender == 'male':
                first_name = random.choice(self.FIRST_NAMES_MALE)
            else:
                first_name = random.choice(self.FIRST_NAMES_FEMALE)
            
            last_name = random.choice(self.LAST_NAMES)
            city, state, postal = random.choice(self.CITIES)
            
            # Random DOB between 1 and 80 years ago
            days_ago = random.randint(365, 365 * 80)
            dob = timezone.now().date() - timedelta(days=days_ago)
            
            # Generate unique identifiers
            mrn = f'MRN{i+1:06d}'
            barcode = Patient.generate_barcode_id()
            
            registered_by = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
            patient, created = Patient.objects.get_or_create(
                mrn=mrn,
                hospital=hospital,
                defaults={
                    'barcode_id': barcode,
                    'first_name': first_name,
                    'last_name': last_name,
                    'date_of_birth': dob,
                    'gender': gender,
                    'phone': f'+91-{random.randint(7000000000, 9999999999)}',
                    'email': f'{first_name.lower()}.{last_name.lower()}{i}@email.com',
                    'address_line1': f'{random.randint(1, 999)}, {random.choice(self.STREETS)}',
                    'city': city,
                    'state': state,
                    'postal_code': postal,
                    'country': 'India',
                    'emergency_contact_name': f'{random.choice(self.FIRST_NAMES_MALE)} {last_name}',
                    'emergency_contact_phone': f'+91-{random.randint(7000000000, 9999999999)}',
                    'emergency_contact_relationship': random.choice(['Spouse', 'Parent', 'Sibling', 'Child']),
                    'status': 'active',
                    'registered_by': registered_by,
                }
            )
            patients.append(patient)
            if created:
                self.stdout.write(f'  Created patient: {first_name} {last_name}')
        
        return patients

    def create_visits(self, patients, departments, hospital):
        visit_types = ['opd', 'emergency', 'day_care']
        statuses = ['in_progress', 'open', 'completed']
        created_visits = []
        
        # Create visits for the past 7 days
        for day_offset in range(7):
            visit_date = timezone.now() - timedelta(days=day_offset)
            num_visits = random.randint(10, 25) if day_offset == 0 else random.randint(5, 15)
            
            for v in range(num_visits):
                patient = random.choice(patients)
                dept = random.choice(departments[:10])  # Clinical departments
                
                visit_number = f'V{visit_date.strftime("%Y%m%d")}{random.randint(1000, 9999)}'
                barcode = f'VIS{uuid.uuid4().hex[:12].upper()}'
                
                try:
                    attending = random.choice(self.doctors) if getattr(self, 'doctors', None) else None
                    nurse = random.choice(self.nurses) if getattr(self, 'nurses', None) else None
                    visit = Visit.objects.create(
                        patient=patient,
                        hospital=hospital,
                        department=dept,
                        visit_number=visit_number,
                        barcode_id=barcode,
                        visit_type=random.choice(visit_types),
                        status='completed' if day_offset > 0 else random.choice(statuses),
                        visit_date=visit_date.date(),
                        check_in_time=visit_date.replace(
                            hour=random.randint(8, 17),
                            minute=random.randint(0, 59)
                        ),
                        chief_complaint=random.choice(self.CHIEF_COMPLAINTS),
                        attending_doctor=attending,
                        primary_nurse=nurse,
                    )
                    created_visits.append(visit)
                    
                    if day_offset == 0:
                        status = random.choice(['waiting', 'called', 'in_progress'])
                        counter = ""
                        room = ""
                        now = timezone.now()
                        issued_at = now - timedelta(minutes=random.randint(5, 60))
                        called_at = None
                        
                        if status in ['called', 'in_progress']:
                            counter = str(random.randint(1, 10))
                            room = f"Room {counter}"
                            called_at = issued_at + timedelta(minutes=random.randint(1, 10))
                            
                        assigned = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
                        token = PatientToken.objects.create(
                            patient=patient,
                            visit=visit,
                            hospital=hospital,
                            department=dept,
                            token_number=f'TKN-{dept.code[:3]}-{random.randint(100, 999)}',
                            token_date=visit_date.date(),
                            priority=random.choice(['normal', 'urgent', 'normal', 'normal']),
                            status=status,
                            counter_number=counter,
                            room_number=room,
                            called_at=called_at,
                            created_by=assigned,
                            updated_by=assigned,
                            assigned_to=assigned
                        )
                        # Override auto_now_add issued_at
                        PatientToken.objects.filter(id=token.id).update(issued_at=issued_at)
                except Exception as e:
                    # Skip duplicates
                    continue
        
        self.stdout.write(f'  Created {len(created_visits)} visits and tokens')
        return created_visits

    def create_modalities(self, departments):
        """Create imaging modalities."""
        modality_data = [
            ('CT', 'CT Scan', 'ct', 'General CT imaging'),
            ('MRI', 'MRI', 'mri', 'Magnetic Resonance Imaging'),
            ('XRAY', 'X-Ray', 'xray', 'Standard X-Ray imaging'),
            ('US', 'Ultrasound', 'ultrasound', 'Ultrasound sonography'),
            ('PETCT', 'PET-CT', 'pet', 'PET-CT combined imaging'),
            ('MAMMO', 'Mammography', 'mammography', 'Breast imaging'),
        ]
        
        modalities = []
        rad_dept = None
        for dept in departments:
            if dept.code == 'RAD':
                rad_dept = dept
                break
        
        for code, name, mod_type, desc in modality_data:
            audit_user = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
            modality, created = ImagingModality.objects.get_or_create(
                code=code,
                defaults={
                    'name': name,
                    'modality_type': mod_type,
                    'description': desc,
                    'department': rad_dept,
                    'is_active': True,
                    'created_by': audit_user,
                    'updated_by': audit_user,
                }
            )
            modalities.append(modality)
            if created:
                self.stdout.write(f'  Created modality: {name}')
        
        return modalities

    def create_radiology_orders(self, visits, modalities, hospital):
        """Create radiology orders (scans)."""
        procedures = {
            'ct': ['CT Head', 'CT Chest', 'CT Abdomen', 'CT Spine', 'CT Angiography'],
            'mri': ['MRI Brain', 'MRI Spine', 'MRI Knee', 'MRI Shoulder', 'MRI Abdomen'],
            'xray': ['Chest X-Ray', 'Spine X-Ray', 'Hand X-Ray', 'Foot X-Ray', 'Abdominal X-Ray'],
            'ultrasound': ['Abdominal US', 'Pelvic US', 'Thyroid US', 'Echocardiogram', 'Renal US'],
            'pet': ['Whole Body PET-CT', 'Brain PET-CT', 'Cardiac PET-CT'],
            'mammography': ['Screening Mammogram', 'Diagnostic Mammogram'],
        }
        
        body_parts = {
            'ct': ['Head', 'Chest', 'Abdomen', 'Spine', 'Pelvis'],
            'mri': ['Brain', 'Spine', 'Knee', 'Shoulder', 'Abdomen'],
            'xray': ['Chest', 'Spine', 'Hand', 'Foot', 'Abdomen'],
            'ultrasound': ['Abdomen', 'Pelvis', 'Thyroid', 'Heart', 'Kidney'],
            'pet': ['Whole Body', 'Brain', 'Heart'],
            'mammography': ['Breast', 'Breast'],
        }
        
        statuses = ['ordered', 'scheduled', 'completed', 'reported']
        count = 0
        
        # Create radiology orders for random visits
        sample_visits = random.sample(visits, min(30, len(visits)))
        
        for visit in sample_visits:
            modality = random.choice(modalities)
            mod_type = modality.modality_type
            
            proc_list = procedures.get(mod_type, ['General Imaging'])
            body_list = body_parts.get(mod_type, ['General'])
            
            order_number = f'R{timezone.now().strftime("%Y%m%d")}{random.randint(1000, 9999)}'
            accession = f'ACC{uuid.uuid4().hex[:8].upper()}'
            
            try:
                ordered_by = random.choice(self.doctors) if getattr(self, 'doctors', None) else None
                RadiologyOrder.objects.create(
                    order_number=order_number,
                    accession_number=accession,
                    visit=visit,
                    patient=visit.patient,
                    hospital=hospital,
                    ordering_department=visit.department,
                    modality=modality,
                    procedure_name=random.choice(proc_list),
                    body_part=random.choice(body_list),
                    laterality=random.choice(['left', 'right', 'bilateral', 'na']),
                    status=random.choice(statuses),
                    priority=random.choice(['routine', 'urgent', 'routine', 'routine']),
                    clinical_history=random.choice(self.CHIEF_COMPLAINTS),
                    scheduled_date=timezone.now() + timedelta(days=random.randint(0, 3)),
                    ordered_by=ordered_by,
                )
                count += 1
            except Exception as e:
                continue
        
        self.stdout.write(f'  Created {count} radiology orders (scans)')

    def create_clinical_master_data(self):
        """Create diagnosis, procedure, and medication master data."""
        diagnosis_data = [
            ('J06.9', 'Acute upper respiratory infection, unspecified', 'Acute URI', 'Infectious'),
            ('I10', 'Essential (primary) hypertension', 'Hypertension', 'Cardiovascular'),
            ('E11.9', 'Type 2 diabetes mellitus without complications', 'Type 2 Diabetes', 'Endocrine'),
            ('K21.9', 'Gastro-esophageal reflux disease without esophagitis', 'GERD', 'Digestive'),
            ('M54.5', 'Low back pain', 'Low Back Pain', 'Musculoskeletal'),
        ]
        procedure_data = [
            ('93000', 'Electrocardiogram, routine ECG', 'ECG', 'Cardiology'),
            ('71046', 'Chest X-ray, 2 views', 'Chest X-Ray', 'Radiology'),
            ('36415', 'Collection of venous blood by venipuncture', 'Venipuncture', 'Laboratory'),
            ('99213', 'Office/outpatient visit, established patient', 'Outpatient Visit', 'Evaluation'),
        ]
        medication_data = [
            ('Paracetamol', 'Tylenol', 'tablet', '500', 'mg', 'Analgesic', 'Pain Relief'),
            ('Amoxicillin', 'Amoxil', 'capsule', '250', 'mg', 'Antibiotic', 'Anti-Infective'),
            ('Amlodipine', 'Norvasc', 'tablet', '5', 'mg', 'Antihypertensive', 'Cardiovascular'),
            ('Omeprazole', 'Prilosec', 'capsule', '20', 'mg', 'PPI', 'Gastrointestinal'),
        ]

        diagnoses = []
        for code, description, short_desc, category in diagnosis_data:
            diag, _ = Diagnosis.objects.get_or_create(
                code=code,
                defaults={
                    'description': description,
                    'short_description': short_desc,
                    'category': category,
                    'chapter': category,
                    'is_billable': True,
                    'is_active': True,
                }
            )
            diagnoses.append(diag)

        procedures = []
        for code, description, short_desc, category in procedure_data:
            proc, _ = Procedure.objects.get_or_create(
                code=code,
                defaults={
                    'description': description,
                    'short_description': short_desc,
                    'category': category,
                    'is_active': True,
                }
            )
            procedures.append(proc)

        medications = []
        for generic, brand, form, strength, unit, drug_class, therapeutic_class in medication_data:
            med, _ = Medication.objects.get_or_create(
                generic_name=generic,
                strength=strength,
                form=form,
                defaults={
                    'brand_name': brand,
                    'unit': unit,
                    'drug_class': drug_class,
                    'therapeutic_class': therapeutic_class,
                    'controlled_substance': False,
                    'is_active': True,
                }
            )
            medications.append(med)

        self.stdout.write('  Created clinical master data')
        return diagnoses, procedures, medications

    def create_clinical_records(self, visits, diagnoses, procedures, medications):
        """Create clinical notes, vitals, diagnoses, procedures, and medication orders."""
        doctors = list(User.objects.filter(role=UserRole.DOCTOR))
        nurses = list(User.objects.filter(role=UserRole.NURSE))
        if not doctors:
            doctors = list(User.objects.all()[:1])
        if not nurses:
            nurses = list(User.objects.all()[:1])

        note_types = ['soap', 'progress', 'admission']
        count_notes = 0
        count_vitals = 0
        count_dx = 0
        count_proc = 0
        count_meds = 0

        for visit in random.sample(visits, min(len(visits), 40)):
            patient = visit.patient
            author = random.choice(doctors)
            nurse = random.choice(nurses)

            ClinicalNote.objects.create(
                visit=visit,
                patient=patient,
                note_type=random.choice(note_types),
                title=f"{patient.first_name} {patient.last_name} - Clinical Note",
                content=random.choice(self.CHIEF_COMPLAINTS),
                subjective=random.choice(self.CHIEF_COMPLAINTS),
                objective="Vitals stable. No acute distress.",
                assessment="Stable condition.",
                plan="Continue current management.",
                author=author,
                author_role=author.role,
                department=visit.department,
                status=random.choice(['draft', 'signed']),
                note_datetime=visit.check_in_time or timezone.now(),
            )
            count_notes += 1

            VitalSign.objects.create(
                visit=visit,
                patient=patient,
                observed_at=visit.check_in_time or timezone.now(),
                temperature=round(random.uniform(36.5, 38.2), 1),
                pulse=random.randint(60, 110),
                respiratory_rate=random.randint(12, 22),
                blood_pressure_systolic=random.randint(110, 140),
                blood_pressure_diastolic=random.randint(70, 95),
                oxygen_saturation=round(random.uniform(94, 99), 1),
                pain_score=random.randint(0, 6),
                weight_kg=round(random.uniform(55, 90), 1),
                height_cm=round(random.uniform(150, 185), 1),
                recorded_by=nurse,
            )
            count_vitals += 1

            diag = random.choice(diagnoses)
            PatientDiagnosis.objects.create(
                visit=visit,
                patient=patient,
                diagnosis=diag,
                diagnosis_type=random.choice(['admitting', 'working', 'final']),
                is_primary=True,
                clinical_status='active',
                diagnosed_by=author,
                diagnosed_at=visit.check_in_time or timezone.now(),
            )
            count_dx += 1

            proc = random.choice(procedures)
            PatientProcedure.objects.create(
                visit=visit,
                patient=patient,
                procedure=proc,
                procedure_date=visit.check_in_time or timezone.now(),
                location=visit.department.name if visit.department else 'OPD',
                status=random.choice(['scheduled', 'completed']),
                primary_surgeon=author,
            )
            count_proc += 1

            med = random.choice(medications)
            MedicationOrder.objects.create(
                order_number=f"MED-{uuid.uuid4().hex[:8].upper()}",
                visit=visit,
                patient=patient,
                medication=med,
                dose=1,
                dose_unit=med.unit,
                route=random.choice(['oral', 'iv']),
                frequency=random.choice(['BID', 'TID', 'Q8H']),
                start_date=visit.check_in_time or timezone.now(),
                end_date=None,
                status=random.choice(['ordered', 'completed']),
                priority=random.choice(['routine', 'urgent']),
                ordered_by=author,
            )
            count_meds += 1

        self.stdout.write(
            f'  Created clinical records - Notes: {count_notes}, Vitals: {count_vitals}, '
            f'Diagnoses: {count_dx}, Procedures: {count_proc}, Med Orders: {count_meds}'
        )

    def create_queue_tokens(self, patients, departments, hospital):
        """Create mock patient tokens for queue display."""
        from queue_app.models import PatientToken, TokenSequence
        from datetime import date

        today = date.today()
        priorities = ['normal', 'normal', 'normal', 'urgent', 'vip']
        statuses = ['waiting', 'waiting', 'waiting', 'called', 'in_progress']

        # Clear existing tokens for today to avoid duplicates
        PatientToken.objects.filter(token_date=today).delete()
        TokenSequence.objects.filter(date=today).delete()

        count = 0
        sample_patients = random.sample(patients, min(15, len(patients)))

        for i, patient in enumerate(sample_patients):
            dept = random.choice(departments)

            # Get or create token sequence for department
            sequence, _ = TokenSequence.objects.get_or_create(
                hospital=hospital,
                department=dept,
                date=today,
                defaults={'current_number': 0}
            )
            sequence.current_number += 1
            sequence.save()

            token_number = f"TKN-{dept.code}-{sequence.current_number:04d}"
            status = statuses[i % len(statuses)]

            token = PatientToken.objects.create(
                patient=patient,
                hospital=hospital,
                department=dept,
                token_number=token_number,
                token_date=today,
                priority=random.choice(priorities),
                status=status,
                counter_number='1' if status in ['called', 'in_progress'] else '',
            )

            if status == 'called':
                token.called_at = timezone.now() - timedelta(minutes=random.randint(1, 5))
                token.save()
            elif status == 'in_progress':
                token.called_at = timezone.now() - timedelta(minutes=random.randint(5, 10))
                token.started_at = timezone.now() - timedelta(minutes=random.randint(1, 3))
                token.save()

            count += 1

        self.stdout.write(f'  Created {count} queue tokens')

    def create_laboratory_data(self, visits, hospital, departments):
        """Create sample types, test catalog, and lab orders."""
        # Create sample types
        sample_type_data = [
            ('BLOOD', 'Blood', 'purple_tube', 'Venous blood sample'),
            ('SERUM', 'Serum', 'yellow_tube', 'Serum sample'),
            ('URINE', 'Urine', 'urine_cup', 'Urine sample'),
            ('STOOL', 'Stool', 'stool_container', 'Stool sample'),
            ('SWAB', 'Swab', 'swab', 'Throat/nasal swab'),
        ]
        
        sample_types = []
        for code, name, container, desc in sample_type_data:
            audit_user = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
            st, created = SampleType.objects.get_or_create(
                code=code,
                defaults={
                    'name': name,
                    'container_type': container,
                    'description': desc,
                    'is_active': True,
                    'created_by': audit_user,
                    'updated_by': audit_user,
                }
            )
            sample_types.append(st)
            if created:
                self.stdout.write(f'  Created sample type: {name}')
        
        # Get lab department
        lab_dept = None
        for dept in departments:
            if dept.code == 'PATH':
                lab_dept = dept
                break
        
        # Create test catalog
        test_data = [
            ('CBC', 'Complete Blood Count', 'hematology', 'Full blood count analysis'),
            ('BMP', 'Basic Metabolic Panel', 'chemistry', 'Basic metabolic tests'),
            ('LFT', 'Liver Function Test', 'chemistry', 'Liver enzyme panel'),
            ('RFT', 'Renal Function Test', 'chemistry', 'Kidney function tests'),
            ('LIPID', 'Lipid Profile', 'chemistry', 'Cholesterol and triglycerides'),
            ('TSH', 'Thyroid Stimulating Hormone', 'endocrine', 'Thyroid function'),
            ('URINE', 'Urinalysis', 'urinalysis', 'Complete urine analysis'),
            ('HBA1C', 'Glycated Hemoglobin', 'chemistry', 'Diabetes monitoring'),
        ]
        
        tests = []
        for code, name, category, desc in test_data:
            audit_user = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
            test, created = TestCatalog.objects.get_or_create(
                hospital=hospital,
                code=code,
                defaults={
                    'name': name,
                    'category': category,
                    'description': desc,
                    'department': lab_dept,
                    'turnaround_time_hours': random.choice([4, 12, 24]),
                    'is_active': True,
                    'created_by': audit_user,
                    'updated_by': audit_user,
                }
            )
            if created and sample_types:
                test.required_sample_types.add(random.choice(sample_types))
            tests.append(test)
            if created:
                self.stdout.write(f'  Created test: {name}')
        
        # Create lab orders
        statuses = ['ordered', 'sample_collected', 'processing', 'verified', 'final']
        count = 0
        
        sample_visits = random.sample(visits, min(30, len(visits)))
        
        for visit in sample_visits:
            test = random.choice(tests)
            order_number = f'L{timezone.now().strftime("%Y%m%d")}{random.randint(1000, 9999)}'
            
            try:
                ordered_by = random.choice(self.doctors) if getattr(self, 'doctors', None) else None
                LabOrder.objects.create(
                    order_number=order_number,
                    visit=visit,
                    patient=visit.patient,
                    hospital=hospital,
                    ordering_department=visit.department,
                    test=test,
                    status=random.choice(statuses),
                    priority=random.choice(['routine', 'urgent', 'routine', 'routine']),
                    clinical_notes=random.choice(self.CHIEF_COMPLAINTS),
                    ordered_by=ordered_by,
                )
                count += 1
            except Exception:
                continue
        
        self.stdout.write(f'  Created {count} lab orders')

    def create_billing_data(self, visits, hospital, departments):
        """Create services, invoices, and payments."""
        from decimal import Decimal
        
        # Create services first
        service_data = [
            ('CONS-OPD', 'OPD Consultation', 500.00, 'Outpatient consultation', 'consultation'),
            ('CONS-SPEC', 'Specialist Consultation', 1000.00, 'Specialist doctor consultation', 'consultation'),
            ('LAB-CBC', 'CBC Test', 350.00, 'Complete blood count', 'lab_test'),
            ('LAB-LFT', 'Liver Function Test', 800.00, 'Liver enzyme panel', 'lab_test'),
            ('RAD-XRAY', 'X-Ray', 400.00, 'Digital X-Ray', 'imaging'),
            ('RAD-CT', 'CT Scan', 5000.00, 'CT imaging', 'imaging'),
            ('ROOM-GEN', 'General Ward', 1500.00, 'General ward per day', 'room'),
            ('ROOM-PVT', 'Private Room', 4000.00, 'Private room per day', 'room'),
        ]
        
        services = []
        for code, name, price, desc, svc_type in service_data:
            audit_user = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
            service, created = Service.objects.get_or_create(
                code=code,
                hospital=hospital,
                defaults={
                    'name': name,
                    'description': desc,
                    'service_type': svc_type,
                    'is_active': True,
                    'created_by': audit_user,
                    'updated_by': audit_user,
                }
            )
            services.append(service)
            if created:
                self.stdout.write(f'  Created service: {name}')
        
        # Create invoices
        statuses = ['draft', 'finalized', 'sent', 'partial', 'paid']
        payment_types = ['self_pay', 'insurance', 'corporate']
        count_inv = 0
        count_pay = 0
        
        sample_visits = random.sample(visits, min(25, len(visits)))
        
        for i, visit in enumerate(sample_visits):
            inv_number = f'{hospital.code}-INV-{timezone.now().strftime("%Y%m%d")}-{i+1:06d}'
            
            # Calculate random amounts
            subtotal = Decimal(str(random.randint(500, 15000)))
            tax = subtotal * Decimal('0.05')
            total = subtotal + tax
            status = random.choice(statuses)
            
            if status == 'paid':
                paid = total
                balance = Decimal('0')
            elif status == 'partial':
                paid = total * Decimal(str(random.uniform(0.3, 0.7)))
                balance = total - paid
            else:
                paid = Decimal('0')
                balance = total
            
            try:
                generated_by = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
                invoice = Invoice.objects.create(
                    invoice_number=inv_number,
                    visit=visit,
                    patient=visit.patient,
                    hospital=hospital,
                    invoice_date=visit.visit_date or timezone.now().date(),
                    due_date=(visit.visit_date or timezone.now().date()) + timedelta(days=30),
                    subtotal=subtotal,
                    tax_amount=tax,
                    total_amount=total,
                    amount_paid=paid,
                    balance_due=balance,
                    status=status,
                    payment_type=random.choice(payment_types),
                    generated_by=generated_by,
                )
                count_inv += 1
                
                # Create payment for paid/partial invoices
                if status in ['paid', 'partial'] and paid > 0:
                    receipt_number = f'RCP-{timezone.now().strftime("%Y%m%d")}-{count_pay+1:06d}'
                    received_by = random.choice(self.staff_users) if getattr(self, 'staff_users', None) else None
                    Payment.objects.create(
                        receipt_number=receipt_number,
                        patient=visit.patient,
                        invoice=invoice,
                        amount=paid,
                        payment_date=visit.visit_date or timezone.now().date(),
                        payment_method=random.choice(['cash', 'credit_card', 'debit_card', 'bank_transfer']),
                        source='patient',
                        received_by=received_by,
                        status='completed',
                    )
                    count_pay += 1
            except Exception:
                continue
        
        self.stdout.write(f'  Created {count_inv} invoices and {count_pay} payments')
