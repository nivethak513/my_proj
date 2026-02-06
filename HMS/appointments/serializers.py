"""Serializers for appointments app."""

from rest_framework import serializers
from .models import Appointment, AppointmentStatus, AppointmentScheduleSettings


class AppointmentScheduleSettingsSerializer(serializers.ModelSerializer):
    """Serializer for calendar schedule config (used by frontend; no UUID in response)."""

    class Meta:
        model = AppointmentScheduleSettings
        fields = ('slot_duration_minutes', 'day_start_hour', 'day_end_hour')


class AppointmentListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list and calendar."""

    patient_name = serializers.SerializerMethodField()
    patient_mrn = serializers.SerializerMethodField()
    department_name = serializers.CharField(source='department.name', read_only=True)
    assigned_to_name = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn',
            'hospital', 'department', 'department_name',
            'assigned_to', 'assigned_to_name',
            'start_time', 'end_time', 'status', 'reason', 'notes',
            'created_at', 'updated_at',
        ]

    def get_patient_name(self, obj):
        return obj.patient.full_name if obj.patient else None

    def get_patient_mrn(self, obj):
        return obj.patient.mrn if obj.patient else None

    def get_assigned_to_name(self, obj):
        return obj.assigned_to.get_full_name() if obj.assigned_to else None


class AppointmentDetailSerializer(serializers.ModelSerializer):
    """Full serializer for detail and update."""

    patient_name = serializers.SerializerMethodField()
    patient_mrn = serializers.SerializerMethodField()
    department_name = serializers.CharField(source='department.name', read_only=True)
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    assigned_to_name = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn',
            'hospital', 'hospital_name', 'department', 'department_name',
            'assigned_to', 'assigned_to_name',
            'start_time', 'end_time', 'status', 'reason', 'notes',
            'created_at', 'updated_at', 'created_by', 'updated_by',
        ]

    def get_patient_name(self, obj):
        return obj.patient.full_name if obj.patient else None

    def get_patient_mrn(self, obj):
        return obj.patient.mrn if obj.patient else None

    def get_assigned_to_name(self, obj):
        return obj.assigned_to.get_full_name() if obj.assigned_to else None


class AppointmentCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating appointments."""

    class Meta:
        model = Appointment
        fields = [
            'patient', 'hospital', 'department', 'assigned_to',
            'start_time', 'end_time', 'status', 'reason', 'notes',
        ]

    def validate(self, data):
        start = data.get('start_time')
        end = data.get('end_time')
        if start and end and end <= start:
            raise serializers.ValidationError({'end_time': 'End time must be after start time.'})
        patient = data.get('patient')
        status = data.get('status', AppointmentStatus.SCHEDULED)
        if patient and status == AppointmentStatus.BLOCKED:
            raise serializers.ValidationError({'status': 'Blocked slots must not have a patient.'})
        if not patient and status != AppointmentStatus.BLOCKED:
            raise serializers.ValidationError({'patient': 'Scheduled appointment requires a patient.'})
        return data


class AppointmentUpdateSerializer(serializers.ModelSerializer):
    """Serializer for partial update (reschedule, cancel, etc.)."""

    class Meta:
        model = Appointment
        fields = [
            'assigned_to', 'start_time', 'end_time', 'status', 'reason', 'notes',
        ]

    def validate(self, data):
        start = data.get('start_time') or (self.instance and self.instance.start_time)
        end = data.get('end_time') or (self.instance and self.instance.end_time)
        if start and end and end <= start:
            raise serializers.ValidationError({'end_time': 'End time must be after start time.'})
        return data
