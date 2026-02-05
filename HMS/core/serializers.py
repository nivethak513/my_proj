"""
Core Serializers.
"""

from rest_framework import serializers
from .models import Hospital, Department, Ward, Bed, Service, User


class HospitalSerializer(serializers.ModelSerializer):
    """Serializer for hospitals."""
    
    class Meta:
        model = Hospital
        fields = [
            'id', 'code', 'name', 'address', 'city', 'state',
            'country', 'postal_code', 'phone', 'email',
            'license_number', 'license_expiry', 'is_active',
            'timezone', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class DepartmentSerializer(serializers.ModelSerializer):
    """Serializer for departments."""
    
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    
    class Meta:
        model = Department
        fields = [
            'id', 'hospital', 'hospital_name', 'code', 'name',
            'description', 'department_type', 'parent_department',
            'phone', 'email', 'location', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class WardSerializer(serializers.ModelSerializer):
    """Serializer for wards."""
    
    department_name = serializers.CharField(source='department.name', read_only=True)
    
    class Meta:
        model = Ward
        fields = [
            'id', 'department', 'department_name', 'code', 'name',
            'ward_type', 'floor', 'building', 'capacity',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class BedSerializer(serializers.ModelSerializer):
    """Serializer for beds."""
    
    ward_name = serializers.CharField(source='ward.name', read_only=True)
    current_patient_name = serializers.CharField(
        source='current_patient.full_name', 
        read_only=True
    )
    
    class Meta:
        model = Bed
        fields = [
            'id', 'ward', 'ward_name', 'bed_number', 'bed_type',
            'status', 'current_patient', 'current_patient_name',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ServiceSerializer(serializers.ModelSerializer):
    """Serializer for services."""
    
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    
    class Meta:
        model = Service
        fields = [
            'id', 'hospital', 'hospital_name', 'code', 'name',
            'description', 'service_type', 'department', 'department_name',
            'cpt_code', 'icd_code', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class UserSerializer(serializers.ModelSerializer):
    """Serializer for users."""
    
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'full_name',
            'role', 'employee_id', 'phone', 'hospital', 'hospital_name',
            'department', 'department_name', 'current_shift',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {
            'password': {'write_only': True}
        }
