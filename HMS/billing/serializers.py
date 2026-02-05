"""
Billing serializers for HMS.
"""
from rest_framework import serializers
from .models import Invoice, Charge, Payment, InsuranceProvider, InsurancePlan


class InvoiceSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    generated_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Invoice
        fields = [
            'id', 'invoice_number', 'patient', 'patient_name', 'visit', 'visit_number',
            'hospital', 'hospital_name', 'invoice_date', 'due_date',
            'subtotal', 'tax_amount', 'discount_amount', 'total_amount',
            'amount_paid', 'balance_due', 'insurance_billed', 'insurance_paid',
            'patient_responsibility', 'status', 'payment_type', 'notes',
            'created_at', 'updated_at', 'generated_by_name'
        ]
        read_only_fields = ['invoice_number', 'created_at', 'updated_at']

    def get_generated_by_name(self, obj):
        if obj.generated_by:
            return obj.generated_by.get_full_name()
        return '-'


class ChargeSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    visit_number = serializers.CharField(source='visit.visit_number', read_only=True)
    service_name = serializers.CharField(source='service.name', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    
    class Meta:
        model = Charge
        fields = [
            'id', 'visit', 'visit_number', 'patient', 'patient_name',
            'service', 'service_name', 'quantity', 'unit_price', 'total_amount',
            'discount_percentage', 'discount_amount', 'net_amount',
            'department', 'department_name', 'charge_date', 'status',
            'source_type', 'notes', 'created_at', 'updated_at'
        ]


class PaymentSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    invoice_number = serializers.CharField(source='invoice.invoice_number', read_only=True)
    received_by_name = serializers.CharField(source='received_by.get_full_name', read_only=True)
    
    class Meta:
        model = Payment
        fields = [
            'id', 'receipt_number', 'patient', 'patient_name',
            'invoice', 'invoice_number', 'amount', 'payment_date',
            'payment_method', 'source', 'transaction_reference',
            'status', 'notes', 'received_by_name', 'created_at', 'updated_at'
        ]
        read_only_fields = ['receipt_number', 'created_at', 'updated_at']


class InsuranceProviderSerializer(serializers.ModelSerializer):
    class Meta:
        model = InsuranceProvider
        fields = [
            'id', 'code', 'name', 'address', 'phone', 'email', 'website',
            'provider_type', 'payer_id', 'is_active', 'created_at', 'updated_at'
        ]


class InsurancePlanSerializer(serializers.ModelSerializer):
    provider_name = serializers.CharField(source='provider.name', read_only=True)
    
    class Meta:
        model = InsurancePlan
        fields = [
            'id', 'provider', 'provider_name', 'code', 'name', 'description',
            'plan_type', 'coverage_percentage', 'deductible', 'copay',
            'max_out_of_pocket', 'effective_from', 'effective_to', 'is_active',
            'created_at', 'updated_at'
        ]
