"""
Billing API views for HMS.
"""
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from core.pagination import TabulatorPagination

from .models import Invoice, Charge, Payment, InsuranceProvider, InsurancePlan
from .serializers import (
    InvoiceSerializer, ChargeSerializer, PaymentSerializer,
    InsuranceProviderSerializer, InsurancePlanSerializer
)


class InvoiceViewSet(viewsets.ModelViewSet):
    """API endpoint for invoices."""
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = InvoiceSerializer
    
    tabulator_sort_fields = ['invoice_number', 'invoice_date', 'due_date', 'status', 'total_amount']
    tabulator_filter_fields = ['status', 'payment_type']
    search_fields = ['invoice_number', 'patient__first_name', 'patient__last_name']
    
    def get_queryset(self):
        queryset = Invoice.objects.select_related(
            'patient', 'visit', 'hospital', 'generated_by'
        ).order_by('-invoice_date')
        
        # Filter by status
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        # Search
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                invoice_number__icontains=search
            ) | queryset.filter(
                patient__first_name__icontains=search
            ) | queryset.filter(
                patient__last_name__icontains=search
            )
        
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(
            generated_by=self.request.user,
            created_by=self.request.user,
            modified_by=self.request.user
        )
    
    def perform_update(self, serializer):
        serializer.save(modified_by=self.request.user)


class ChargeViewSet(viewsets.ModelViewSet):
    """API endpoint for charges."""
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = ChargeSerializer
    
    tabulator_sort_fields = ['charge_date', 'status', 'net_amount']
    tabulator_filter_fields = ['status', 'source_type']
    
    def get_queryset(self):
        queryset = Charge.objects.select_related(
            'patient', 'visit', 'service', 'department'
        ).order_by('-charge_date')
        
        # Filter by visit
        visit_id = self.request.query_params.get('visit')
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        
        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        # Filter by status
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(
            captured_by=self.request.user,
            created_by=self.request.user,
            modified_by=self.request.user
        )
    
    def perform_update(self, serializer):
        serializer.save(modified_by=self.request.user)


class PaymentViewSet(viewsets.ModelViewSet):
    """API endpoint for payments."""
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = PaymentSerializer
    
    tabulator_sort_fields = ['receipt_number', 'payment_date', 'amount', 'status']
    tabulator_filter_fields = ['status', 'payment_method', 'source']
    
    def get_queryset(self):
        queryset = Payment.objects.select_related(
            'patient', 'invoice', 'received_by'
        ).order_by('-payment_date')
        
        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        # Filter by invoice
        invoice_id = self.request.query_params.get('invoice')
        if invoice_id:
            queryset = queryset.filter(invoice_id=invoice_id)
        
        # Filter by status
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)
        
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(
            received_by=self.request.user,
            created_by=self.request.user,
            modified_by=self.request.user
        )
    
    def perform_update(self, serializer):
        serializer.save(modified_by=self.request.user)


class InsuranceProviderViewSet(viewsets.ModelViewSet):
    """API endpoint for insurance providers."""
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = InsuranceProviderSerializer
    
    def get_queryset(self):
        queryset = InsuranceProvider.objects.order_by('name')
        
        # Filter active only
        active = self.request.query_params.get('active')
        if active == 'true':
            queryset = queryset.filter(is_active=True)
        
        return queryset


class InsurancePlanViewSet(viewsets.ModelViewSet):
    """API endpoint for insurance plans."""
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = InsurancePlanSerializer
    
    def get_queryset(self):
        queryset = InsurancePlan.objects.select_related('provider').order_by('provider__name', 'name')
        
        # Filter by provider
        provider_id = self.request.query_params.get('provider')
        if provider_id:
            queryset = queryset.filter(provider_id=provider_id)
        
        # Filter active only
        active = self.request.query_params.get('active')
        if active == 'true':
            queryset = queryset.filter(is_active=True)
        
        return queryset
