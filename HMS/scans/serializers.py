"""Serializers for scans app."""

from rest_framework import serializers
from .models import RadiologyOrder, ImagingModality


class RadiologyOrderListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for radiology order list views."""

    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    patient_mrn = serializers.CharField(source='patient.mrn', read_only=True)
    modality_name = serializers.CharField(source='modality.name', read_only=True)
    modality_type = serializers.CharField(source='modality.modality_type', read_only=True)
    department_name = serializers.CharField(
        source='ordering_department.name', read_only=True
    )
    ordered_by_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()

    performed_at = serializers.DateTimeField(source='imaging_completed_at', read_only=True)

    class Meta:
        model = RadiologyOrder
        fields = [
            'id', 'order_number', 'accession_number', 'patient', 'patient_name',
            'patient_mrn', 'modality', 'modality_name', 'modality_type',
            'procedure_name', 'body_part', 'laterality', 'priority', 'status',
            'scheduled_date', 'department_name', 'ordered_by_name',
            'ordered_at', 'performed_at',
            'created_at', 'updated_at', 'created_by_name', 'modified_by_name'
        ]

    def get_ordered_by_name(self, obj):
        if obj.ordered_by:
            return obj.ordered_by.get_full_name()
        return '-'

    def get_created_by_name(self, obj):
        if hasattr(obj, 'created_by') and obj.created_by:
            return obj.created_by.get_full_name()
        if obj.ordered_by:
            return obj.ordered_by.get_full_name()
        return 'System'

    def get_modified_by_name(self, obj):
        if hasattr(obj, 'updated_by') and obj.updated_by:
            return obj.updated_by.get_full_name()
        if obj.ordered_by:
            return obj.ordered_by.get_full_name()
        return 'System'
