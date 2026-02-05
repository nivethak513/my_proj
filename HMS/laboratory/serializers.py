"""Serializers for laboratory app."""

from rest_framework import serializers
from .models import Sample, LabOrder


class SampleSerializer(serializers.ModelSerializer):
    """Serializer for lab samples."""

    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    sample_type_name = serializers.CharField(source='sample_type.name', read_only=True)

    class Meta:
        model = Sample
        fields = [
            'id', 'sample_id', 'barcode_id', 'visit', 'patient', 'patient_name',
            'sample_type', 'sample_type_name', 'status', 'ordered_at',
            'collected_at', 'received_at', 'completed_at', 'department',
            'hospital', 'created_at', 'updated_at'
        ]


class LabOrderListSerializer(serializers.ModelSerializer):
    """Serializer for lab order list views."""

    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    test_name = serializers.CharField(source='test.name', read_only=True)

    class Meta:
        model = LabOrder
        fields = [
            'id', 'order_number', 'visit', 'patient', 'patient_name',
            'test', 'test_name', 'status', 'priority', 'ordered_at',
            'expected_completion', 'created_at', 'updated_at'
        ]
