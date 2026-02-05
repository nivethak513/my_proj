"""Serializers for queue app."""

from rest_framework import serializers
from .models import PatientToken


class PatientTokenSerializer(serializers.ModelSerializer):
    """Serializer for patient tokens."""

    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    patient_mrn = serializers.CharField(source='patient.mrn', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    assigned_to_name = serializers.CharField(
        source='assigned_to.get_full_name',
        read_only=True
    )
    wait_time_minutes = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PatientToken
        fields = [
            'id', 'token_number', 'token_date', 'patient', 'patient_name',
            'patient_mrn', 'department', 'department_name', 'priority',
            'status', 'counter_number', 'room_number', 'assigned_to',
            'assigned_to_name', 'issued_at', 'called_at', 'started_at',
            'completed_at', 'wait_time_minutes', 'created_at', 'updated_at',
            'created_by_name', 'modified_by_name'
        ]

    def get_wait_time_minutes(self, obj):
        """Calculate current wait time."""
        from django.utils import timezone

        if obj.status == 'completed':
            if obj.called_at and obj.issued_at:
                return int((obj.called_at - obj.issued_at).total_seconds() / 60)
        elif obj.status in ['waiting', 'called']:
            return int((timezone.now() - obj.issued_at).total_seconds() / 60)
        return 0

    def get_created_by_name(self, obj):
        if hasattr(obj, 'created_by') and obj.created_by:
            return obj.created_by.get_full_name()
        if obj.assigned_to:
            return obj.assigned_to.get_full_name()
        return 'System'

    def get_modified_by_name(self, obj):
        if hasattr(obj, 'updated_by') and obj.updated_by:
            return obj.updated_by.get_full_name()
        if obj.assigned_to:
            return obj.assigned_to.get_full_name()
        return 'System'
