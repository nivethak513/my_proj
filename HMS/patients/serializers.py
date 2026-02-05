"""
Serializers for patients app.
"""

from rest_framework import serializers
from .models import Patient, PatientIdentifier


class PatientIdentifierSerializer(serializers.ModelSerializer):
    """Serializer for patient identifiers."""

    class Meta:
        model = PatientIdentifier
        fields = [
            'id', 'identifier_type', 'identifier_value',
            'issuing_authority', 'is_primary', 'is_active',
            'valid_from', 'valid_to'
        ]


class PatientListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for patient list views."""
    
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    age = serializers.IntegerField(read_only=True)
    full_name = serializers.CharField(read_only=True)
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = [
            'id', 'mrn', 'barcode_id', 'full_name', 'first_name',
            'last_name', 'date_of_birth', 'age', 'gender', 'phone',
            'status', 'hospital_name', 'registered_at',
            'created_by_name', 'modified_by_name',
            'created_at', 'updated_at'
        ]

    def get_created_by_name(self, obj):
        if getattr(obj, 'registered_by', None):
            return obj.registered_by.get_full_name()
        return 'System'

    def get_modified_by_name(self, obj):
        if getattr(obj, 'registered_by', None):
            return obj.registered_by.get_full_name()
        return 'System'


class PatientDetailSerializer(serializers.ModelSerializer):
    """Full serializer for patient detail views."""

    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    age = serializers.IntegerField(read_only=True)
    full_name = serializers.CharField(read_only=True)
    identifiers = PatientIdentifierSerializer(many=True, read_only=True)
    insurance_provider_name = serializers.CharField(
        source='insurance_provider.name',
        read_only=True
    )

    class Meta:
        model = Patient
        fields = [
            'id', 'hospital', 'hospital_name', 'mrn', 'barcode_id',
            'qr_code', 'full_name', 'first_name', 'middle_name', 'last_name',
            'date_of_birth', 'age', 'gender', 'phone', 'email',
            'address_line1', 'address_line2', 'city', 'state', 'country',
            'postal_code', 'national_id', 'passport_number',
            'emergency_contact_name', 'emergency_contact_phone',
            'emergency_contact_relationship',
            'insurance_provider', 'insurance_provider_name',
            'insurance_id', 'insurance_group',
            'status', 'registered_at', 'registered_by',
            'identifiers', 'version', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'mrn', 'barcode_id', 'registered_at', 'version']


class PatientCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new patients."""

    class Meta:
        model = Patient
        fields = [
            'hospital', 'first_name', 'middle_name', 'last_name',
            'date_of_birth', 'gender', 'phone', 'email',
            'address_line1', 'address_line2', 'city', 'state',
            'country', 'postal_code', 'national_id', 'passport_number',
            'emergency_contact_name', 'emergency_contact_phone',
            'emergency_contact_relationship',
            'insurance_provider', 'insurance_id', 'insurance_group'
        ]

    def create(self, validated_data):
        """Create patient with auto-generated MRN and barcode."""
        from datetime import date

        hospital = validated_data['hospital']

        today = date.today()
        count = Patient.objects.filter(
            hospital=hospital,
            created_at__date=today
        ).count() + 1
        mrn = f"{hospital.code}-{today.strftime('%Y%m%d')}-{count:05d}"

        barcode_id = Patient.generate_barcode_id()

        validated_data['mrn'] = mrn
        validated_data['barcode_id'] = barcode_id
        validated_data['registered_by'] = self.context['request'].user

        return super().create(validated_data)
