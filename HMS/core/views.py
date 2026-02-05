"""
Core API Views for master data.
"""

from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from core.pagination import TabulatorPagination
from .models import Hospital, Department, Ward, Bed, Service, User
from .serializers import (
    HospitalSerializer, DepartmentSerializer, WardSerializer,
    BedSerializer, ServiceSerializer, UserSerializer
)


class HospitalViewSet(viewsets.ModelViewSet):
    """API endpoint for hospitals."""
    
    permission_classes = [IsAuthenticated]
    serializer_class = HospitalSerializer
    pagination_class = TabulatorPagination
    
    tabulator_sort_fields = ['code', 'name', 'city', 'created_at']
    tabulator_filter_fields = ['code', 'name', 'city', 'is_active']
    search_fields = ['code', 'name', 'city', 'license_number']
    
    def get_queryset(self):
        return Hospital.objects.filter(is_deleted=False)


class DepartmentViewSet(viewsets.ModelViewSet):
    """API endpoint for departments."""
    
    permission_classes = [IsAuthenticated]
    serializer_class = DepartmentSerializer
    pagination_class = TabulatorPagination
    
    tabulator_sort_fields = ['code', 'name', 'department_type', 'created_at']
    tabulator_filter_fields = ['code', 'name', 'department_type', 'hospital', 'is_active']
    search_fields = ['code', 'name']
    
    def get_queryset(self):
        queryset = Department.objects.filter(is_deleted=False).select_related('hospital')
        
        # Filter by hospital if specified
        hospital_id = self.request.query_params.get('hospital')
        if hospital_id:
            queryset = queryset.filter(hospital_id=hospital_id)
        
        return queryset


class WardViewSet(viewsets.ModelViewSet):
    """API endpoint for wards."""
    
    permission_classes = [IsAuthenticated]
    serializer_class = WardSerializer
    pagination_class = TabulatorPagination
    
    tabulator_sort_fields = ['code', 'name', 'ward_type', 'created_at']
    tabulator_filter_fields = ['code', 'name', 'ward_type', 'department', 'is_active']
    search_fields = ['code', 'name']
    
    def get_queryset(self):
        queryset = Ward.objects.filter(is_deleted=False).select_related('department')
        
        department_id = self.request.query_params.get('department')
        if department_id:
            queryset = queryset.filter(department_id=department_id)
        
        return queryset


class BedViewSet(viewsets.ModelViewSet):
    """API endpoint for beds."""
    
    permission_classes = [IsAuthenticated]
    serializer_class = BedSerializer
    pagination_class = TabulatorPagination
    
    tabulator_sort_fields = ['bed_number', 'status', 'bed_type', 'created_at']
    tabulator_filter_fields = ['bed_number', 'status', 'bed_type', 'ward', 'is_active']
    search_fields = ['bed_number']
    
    def get_queryset(self):
        queryset = Bed.objects.filter(is_deleted=False).select_related('ward', 'current_patient')
        
        ward_id = self.request.query_params.get('ward')
        if ward_id:
            queryset = queryset.filter(ward_id=ward_id)
        
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        return queryset


class ServiceViewSet(viewsets.ModelViewSet):
    """API endpoint for services."""
    
    permission_classes = [IsAuthenticated]
    serializer_class = ServiceSerializer
    pagination_class = TabulatorPagination
    
    tabulator_sort_fields = ['code', 'name', 'service_type', 'created_at']
    tabulator_filter_fields = ['code', 'name', 'service_type', 'hospital', 'department', 'is_active']
    search_fields = ['code', 'name']
    
    def get_queryset(self):
        queryset = Service.objects.filter(is_deleted=False).select_related('hospital', 'department')
        
        hospital_id = self.request.query_params.get('hospital')
        if hospital_id:
            queryset = queryset.filter(hospital_id=hospital_id)
        
        service_type = self.request.query_params.get('service_type')
        if service_type:
            queryset = queryset.filter(service_type=service_type)
        
        return queryset


class UserViewSet(viewsets.ModelViewSet):
    """API endpoint for users (admin only)."""
    
    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer
    pagination_class = TabulatorPagination
    
    tabulator_sort_fields = ['email', 'first_name', 'last_name', 'role', 'created_at']
    tabulator_filter_fields = ['email', 'first_name', 'last_name', 'role', 'department', 'is_active']
    search_fields = ['email', 'first_name', 'last_name', 'phone']
    
    def get_queryset(self):
        queryset = User.objects.all().select_related('hospital', 'department')
        
        # Only super_admin can see all users
        if self.request.user.role != 'super_admin':
            # Regular admins can only see users in their hospital
            if self.request.user.role == 'admin':
                queryset = queryset.filter(hospital=self.request.user.hospital)
            else:
                # Other roles can only see themselves
                queryset = queryset.filter(id=self.request.user.id)
        
        return queryset
