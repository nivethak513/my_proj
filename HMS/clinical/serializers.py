from rest_framework import serializers

from .models import (
    ClinicalNote,
    Diagnosis,
    Medication,
    MedicationOrder,
    PatientDiagnosis,
    PatientProcedure,
    Procedure,
    VitalSign,
)


class DiagnosisSerializer(serializers.ModelSerializer):
    class Meta:
        model = Diagnosis
        fields = [
            'id',
            'code',
            'short_description',
            'description',
            'category',
            'chapter',
            'is_billable',
            'is_active',
        ]


class PatientDiagnosisListSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    diagnosis_code = serializers.CharField(source='diagnosis.code', read_only=True)
    diagnosis_short_description = serializers.CharField(
        source='diagnosis.short_description',
        read_only=True
    )
    diagnosed_by_name = serializers.CharField(source='diagnosed_by.get_full_name', read_only=True)

    class Meta:
        model = PatientDiagnosis
        fields = [
            'id',
            'diagnosed_at',
            'diagnosis_code',
            'diagnosis_short_description',
            'diagnosis_type',
            'clinical_status',
            'is_primary',
            'patient_name',
            'visit_number',
            'diagnosed_by_name',
        ]


class PatientProcedureListSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    procedure_code = serializers.CharField(source='procedure.code', read_only=True)
    procedure_short_description = serializers.CharField(
        source='procedure.short_description',
        read_only=True
    )
    primary_surgeon_name = serializers.CharField(
        source='primary_surgeon.get_full_name',
        read_only=True
    )

    class Meta:
        model = PatientProcedure
        fields = [
            'id',
            'procedure_date',
            'procedure_code',
            'procedure_short_description',
            'status',
            'location',
            'patient_name',
            'visit_number',
            'primary_surgeon_name',
        ]


class ProcedureSerializer(serializers.ModelSerializer):
    class Meta:
        model = Procedure
        fields = [
            'id',
            'code',
            'short_description',
            'description',
            'category',
            'work_rvu',
            'is_active',
        ]


class ClinicalNoteListSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    author_name = serializers.CharField(source='author.get_full_name', read_only=True)

    class Meta:
        model = ClinicalNote
        fields = [
            'id',
            'note_datetime',
            'note_type',
            'status',
            'title',
            'patient_name',
            'visit_number',
            'author_name',
        ]


class ClinicalNoteDetailSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    patient_mrn = serializers.CharField(source='patient.mrn', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    author_name = serializers.CharField(source='author.get_full_name', read_only=True)

    class Meta:
        model = ClinicalNote
        fields = [
            'id',
            'note_datetime',
            'note_type',
            'status',
            'title',
            'content',
            'subjective',
            'objective',
            'assessment',
            'plan',
            'patient',
            'patient_name',
            'patient_mrn',
            'visit',
            'visit_number',
            'author_name',
        ]


class ClinicalNoteCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicalNote
        fields = [
            'patient',
            'visit',
            'note_type',
            'title',
            'content',
            'subjective',
            'objective',
            'assessment',
            'plan',
            'status',
        ]

    def validate(self, attrs):
        patient = attrs.get('patient')
        visit = attrs.get('visit')
        if visit and patient and getattr(visit, 'patient_id', None) != patient.id:
            raise serializers.ValidationError(
                {'visit': 'Visit does not belong to the selected patient.'}
            )
        return attrs


class VitalSignListSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    recorded_by_name = serializers.CharField(source='recorded_by.get_full_name', read_only=True)

    class Meta:
        model = VitalSign
        fields = [
            'id',
            'observed_at',
            'patient_name',
            'visit_number',
            'temperature',
            'pulse',
            'respiratory_rate',
            'blood_pressure_systolic',
            'blood_pressure_diastolic',
            'oxygen_saturation',
            'pain_score',
            'weight_kg',
            'height_cm',
            'recorded_by_name',
        ]


class MedicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medication
        fields = [
            'id',
            'generic_name',
            'brand_name',
            'form',
            'strength',
            'unit',
            'drug_class',
            'therapeutic_class',
            'controlled_substance',
            'schedule',
            'is_active',
        ]


class MedicationOrderListSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    medication_name = serializers.SerializerMethodField()
    ordered_by_name = serializers.CharField(source='ordered_by.get_full_name', read_only=True)

    class Meta:
        model = MedicationOrder
        fields = [
            'id',
            'order_number',
            'status',
            'priority',
            'start_date',
            'end_date',
            'patient_name',
            'visit_number',
            'medication_name',
            'dose',
            'dose_unit',
            'route',
            'frequency',
            'prn',
            'ordered_by_name',
            'ordered_at',
        ]

    def get_medication_name(self, obj):
        med = obj.medication
        if not med:
            return ''
        parts = [med.generic_name]
        if med.strength:
            parts.append(str(med.strength))
        if med.form:
            parts.append(str(med.form))
        return ' '.join([p for p in parts if p])
