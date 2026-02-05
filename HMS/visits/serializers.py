"""Serializers for visits app."""

from rest_framework import serializers
from .models import Visit, BedAllocation, Transfer, Discharge


class VisitListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for visit list views."""

    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    patient_mrn = serializers.CharField(source='patient.mrn', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    attending_doctor_name = serializers.CharField(
        source='attending_doctor.get_full_name',
        read_only=True
    )
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Visit
        fields = [
            'id', 'visit_number', 'barcode_id', 'patient', 'patient_name',
            'patient_mrn', 'visit_type', 'status', 'visit_date',
            'department', 'department_name', 'attending_doctor_name',
            'chief_complaint', 'check_in_time', 'created_at', 'updated_at',
            'created_by_name', 'modified_by_name'
        ]

    def get_created_by_name(self, obj):
        if hasattr(obj, 'created_by') and obj.created_by:
            return obj.created_by.get_full_name()
        if obj.attending_doctor:
            return obj.attending_doctor.get_full_name()
        if obj.patient and getattr(obj.patient, 'registered_by', None):
            return obj.patient.registered_by.get_full_name()
        return 'System'

    def get_modified_by_name(self, obj):
        if hasattr(obj, 'updated_by') and obj.updated_by:
            return obj.updated_by.get_full_name()
        if obj.attending_doctor:
            return obj.attending_doctor.get_full_name()
        if obj.patient and getattr(obj.patient, 'registered_by', None):
            return obj.patient.registered_by.get_full_name()
        return 'System'


class VisitDetailSerializer(serializers.ModelSerializer):
    """Full serializer for visit detail views."""

    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    patient_mrn = serializers.CharField(source='patient.mrn', read_only=True)
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    ward_name = serializers.CharField(source='ward.name', read_only=True)
    bed_number = serializers.CharField(source='bed.bed_number', read_only=True)
    attending_doctor_name = serializers.CharField(
        source='attending_doctor.get_full_name',
        read_only=True
    )
    primary_nurse_name = serializers.CharField(
        source='primary_nurse.get_full_name',
        read_only=True
    )

    class Meta:
        model = Visit
        fields = [
            'id', 'visit_number', 'barcode_id', 'patient', 'patient_name',
            'patient_mrn', 'hospital', 'hospital_name', 'department',
            'department_name', 'visit_type', 'status', 'visit_date',
            'check_in_time', 'check_out_time', 'admission_date',
            'discharge_date', 'expected_discharge', 'ward', 'ward_name',
            'bed', 'bed_number', 'attending_doctor', 'attending_doctor_name',
            'primary_nurse', 'primary_nurse_name', 'chief_complaint',
            'primary_diagnosis', 'payment_type', 'version',
            'created_at', 'updated_at'
        ]


class VisitCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new visits."""

    class Meta:
        model = Visit
        fields = [
            'patient', 'hospital', 'department', 'visit_type',
            'chief_complaint', 'attending_doctor', 'payment_type'
        ]

    def create(self, validated_data):
        import uuid

        hospital = validated_data['hospital']
        visit_type = validated_data['visit_type']

        visit_number = Visit.generate_visit_number(hospital, visit_type)
        barcode_id = f"V{hospital.code}{uuid.uuid4().hex[:8].upper()}"

        validated_data['visit_number'] = visit_number
        validated_data['barcode_id'] = barcode_id

        return super().create(validated_data)


class BedAllocationSerializer(serializers.ModelSerializer):
    """Serializer for bed allocations."""

    bed_number = serializers.CharField(source='bed.bed_number', read_only=True)
    ward_name = serializers.CharField(source='bed.ward.name', read_only=True)

    class Meta:
        model = BedAllocation
        fields = [
            'id', 'visit', 'bed', 'bed_number', 'ward_name',
            'allocated_at', 'released_at', 'is_current',
            'change_reason', 'notes'
        ]


class TransferSerializer(serializers.ModelSerializer):
    """Serializer for patient transfers."""

    from_department_name = serializers.CharField(
        source='from_department.name', read_only=True
    )
    to_department_name = serializers.CharField(
        source='to_department.name', read_only=True
    )
    requested_by_name = serializers.CharField(
        source='requested_by.get_full_name', read_only=True
    )

    class Meta:
        model = Transfer
        fields = [
            'id', 'visit', 'from_department', 'from_department_name',
            'from_ward', 'from_bed', 'to_department', 'to_department_name',
            'to_ward', 'to_bed', 'requested_at', 'transferred_at',
            'status', 'transfer_reason', 'requested_by', 'requested_by_name',
            'approved_by'
        ]


class DischargeSerializer(serializers.ModelSerializer):
    """Serializer for discharges."""

    class Meta:
        model = Discharge
        fields = [
            'id', 'visit', 'discharge_type', 'discharge_date',
            'discharge_summary', 'discharge_diagnosis', 'treatment_given',
            'follow_up_required', 'follow_up_date', 'follow_up_instructions',
            'discharge_medications', 'condition_at_discharge', 'discharged_by'
        ]
