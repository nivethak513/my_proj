"""API views for laboratory app."""

from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from core.pagination import TabulatorPagination

from .models import Sample, LabOrder
from .serializers import SampleSerializer, LabOrderListSerializer


class SampleViewSet(viewsets.ModelViewSet):
    """API endpoint for lab samples."""
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = SampleSerializer
    
    tabulator_sort_fields = ['sample_id', 'ordered_at', 'status']
    tabulator_filter_fields = ['status', 'sample_type']
    
    def get_queryset(self):
        queryset = Sample.objects.select_related(
            'patient', 'sample_type', 'hospital', 'department'
        ).order_by('-ordered_at')
        
        # Filter by status
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        # Filter by visit
        visit_id = self.request.query_params.get('visit')
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        
        return queryset


class LabOrderViewSet(viewsets.ModelViewSet):
    """API endpoint for lab orders."""
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = LabOrderListSerializer
    
    tabulator_sort_fields = ['order_number', 'ordered_at', 'status', 'priority']
    tabulator_filter_fields = ['status', 'priority']
    search_fields = ['order_number', 'patient__first_name', 'patient__last_name']
    
    def get_queryset(self):
        queryset = LabOrder.objects.select_related(
            'patient', 'visit', 'test', 'hospital', 'ordering_department', 'ordered_by'
        ).order_by('-ordered_at')
        
        # Filter by status
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        # Filter by visit
        visit_id = self.request.query_params.get('visit')
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        
        # Search
        search = self.request.query_params.get('search')
        if search:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(order_number__icontains=search) |
                Q(patient__first_name__icontains=search) |
                Q(patient__last_name__icontains=search)
            )
        
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(
            ordered_by=self.request.user,
            created_by=self.request.user,
            modified_by=self.request.user
        )
    
    def perform_update(self, serializer):
        serializer.save(modified_by=self.request.user)
