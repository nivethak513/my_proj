"""
Billing models for HMS (Hospital Management System).

Contains:
- Insurance providers and plans
- Charge capture
- Invoices (audit-safe)
- Claims processing
- Payments and adjustments
"""

import uuid
from datetime import date
from decimal import Decimal
from django.db import models
from django.utils import timezone
from django.conf import settings

from core.models import (
    AuditableModel, VersionedModel, Hospital, Department, Service
)


# =============================================================================
# INSURANCE
# =============================================================================

class InsuranceProvider(AuditableModel):
    """Insurance company/provider master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    
    # Contact
    address = models.TextField(blank=True)
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)
    
    # Provider type
    provider_type = models.CharField(
        max_length=30,
        choices=[
            ('private', 'Private Insurance'),
            ('government', 'Government'),
            ('corporate', 'Corporate'),
            ('tpa', 'Third Party Administrator'),
        ]
    )
    
    # For claims
    payer_id = models.CharField(max_length=50, blank=True, help_text="EDI Payer ID")
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_insurance_providers'
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class InsurancePlan(AuditableModel):
    """Insurance plan within a provider."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    provider = models.ForeignKey(
        InsuranceProvider,
        on_delete=models.CASCADE,
        related_name='plans'
    )
    
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    # Plan type
    plan_type = models.CharField(
        max_length=30,
        choices=[
            ('hmo', 'HMO'),
            ('ppo', 'PPO'),
            ('epo', 'EPO'),
            ('pos', 'POS'),
            ('hdhp', 'HDHP'),
            ('medicare', 'Medicare'),
            ('medicaid', 'Medicaid'),
            ('other', 'Other'),
        ]
    )
    
    # Coverage details
    coverage_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=80.00
    )
    deductible = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )
    copay = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )
    max_out_of_pocket = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )
    
    # Effective dates
    effective_from = models.DateField()
    effective_to = models.DateField(null=True, blank=True)
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_insurance_plans'
        unique_together = ['provider', 'code']
        indexes = [
            models.Index(fields=['provider', 'code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.provider.code}:{self.code} - {self.name}"


class PatientInsurance(AuditableModel):
    """Patient's insurance coverage."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.CASCADE,
        related_name='insurance_policies'
    )
    
    plan = models.ForeignKey(
        InsurancePlan,
        on_delete=models.PROTECT,
        related_name='patient_policies'
    )
    
    # Priority
    priority = models.PositiveIntegerField(
        default=1,
        help_text="1=Primary, 2=Secondary, etc."
    )
    
    # Member details
    member_id = models.CharField(max_length=100)
    group_number = models.CharField(max_length=100, blank=True)
    member_name = models.CharField(max_length=200)
    
    # Relationship to subscriber
    relationship = models.CharField(
        max_length=20,
        choices=[
            ('self', 'Self'),
            ('spouse', 'Spouse'),
            ('child', 'Child'),
            ('other', 'Other'),
        ],
        default='self'
    )
    
    # Subscriber (if different from patient)
    subscriber_name = models.CharField(max_length=200, blank=True)
    subscriber_dob = models.DateField(null=True, blank=True)
    subscriber_id = models.CharField(max_length=100, blank=True)
    
    # Coverage period
    effective_from = models.DateField()
    effective_to = models.DateField(null=True, blank=True)
    
    # Verification
    verified = models.BooleanField(default=False)
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_policies'
    )
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_patient_insurance'
        indexes = [
            models.Index(fields=['patient']),
            models.Index(fields=['member_id']),
            models.Index(fields=['is_active']),
        ]
        ordering = ['priority']


# =============================================================================
# CHARGE CAPTURE
# =============================================================================

class Charge(AuditableModel):
    """
    Individual charge for a service.
    Captured during care delivery.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Link to visit/patient
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='charges'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='charges'
    )
    
    # Service details
    service = models.ForeignKey(
        Service,
        on_delete=models.PROTECT,
        related_name='charges'
    )
    
    # Pricing
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    
    # Discount
    discount_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0
    )
    discount_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    net_amount = models.DecimalField(max_digits=12, decimal_places=2)
    
    # Department
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        related_name='charges'
    )
    
    # Charge date
    charge_date = models.DateField(default=date.today)
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('pending', 'Pending'),
            ('posted', 'Posted'),
            ('billed', 'Billed'),
            ('paid', 'Paid'),
            ('void', 'Void'),
            ('adjusted', 'Adjusted'),
        ],
        default='pending'
    )
    
    # Reference to source
    source_type = models.CharField(
        max_length=30,
        choices=[
            ('lab_order', 'Lab Order'),
            ('radiology_order', 'Radiology Order'),
            ('medication', 'Medication'),
            ('procedure', 'Procedure'),
            ('room', 'Room Charge'),
            ('consultation', 'Consultation'),
            ('manual', 'Manual Entry'),
        ],
        blank=True
    )
    source_id = models.UUIDField(null=True, blank=True)
    
    # Captured by
    captured_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='captured_charges'
    )
    
    # Notes
    notes = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_charges'
        indexes = [
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['service']),
            models.Index(fields=['charge_date']),
            models.Index(fields=['status']),
            models.Index(fields=['department', 'charge_date']),
        ]
    
    def save(self, *args, **kwargs):
        # Calculate totals
        self.total_amount = self.quantity * self.unit_price
        self.discount_amount = (self.total_amount * self.discount_percentage) / 100
        self.net_amount = self.total_amount - self.discount_amount
        super().save(*args, **kwargs)


# =============================================================================
# INVOICES
# =============================================================================

class Invoice(VersionedModel):
    """
    Patient invoice.
    Versioned for audit safety - amendments create new versions.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Invoice identification
    invoice_number = models.CharField(max_length=50, unique=True)
    
    # Link to visit/patient
    visit = models.ForeignKey(
        'visits.Visit',
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    
    # Dates
    invoice_date = models.DateField(default=date.today)
    due_date = models.DateField()
    
    # Amounts
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Payment tracking
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    balance_due = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Insurance
    insurance_billed = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    insurance_paid = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    patient_responsibility = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('draft', 'Draft'),
            ('finalized', 'Finalized'),
            ('sent', 'Sent'),
            ('partial', 'Partially Paid'),
            ('paid', 'Paid'),
            ('overdue', 'Overdue'),
            ('cancelled', 'Cancelled'),
            ('written_off', 'Written Off'),
        ],
        default='draft'
    )
    
    # Payment type
    payment_type = models.CharField(
        max_length=20,
        choices=[
            ('self_pay', 'Self Pay'),
            ('insurance', 'Insurance'),
            ('corporate', 'Corporate'),
            ('government', 'Government'),
        ],
        default='self_pay'
    )
    
    # Generated by
    generated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='generated_invoices'
    )
    finalized_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='finalized_invoices'
    )
    finalized_at = models.DateTimeField(null=True, blank=True)
    
    # Notes
    notes = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_invoices'
        indexes = [
            models.Index(fields=['invoice_number']),
            models.Index(fields=['visit']),
            models.Index(fields=['patient']),
            models.Index(fields=['invoice_date']),
            models.Index(fields=['status']),
            models.Index(fields=['due_date']),
            models.Index(fields=['hospital', 'invoice_date']),
        ]
    
    def __str__(self):
        return f"{self.invoice_number} - {self.patient}"
    
    @classmethod
    def generate_invoice_number(cls, hospital):
        """Generate unique invoice number."""
        today = date.today()
        date_part = today.strftime('%Y%m%d')
        
        count = cls.objects.filter(
            hospital=hospital,
            created_at__date=today
        ).count() + 1
        
        return f"{hospital.code}-INV-{date_part}-{count:06d}"
    
    def calculate_totals(self):
        """Calculate invoice totals from line items."""
        items = self.line_items.filter(is_deleted=False)
        
        self.subtotal = sum(item.net_amount for item in items)
        # Tax calculation would be more complex in reality
        self.total_amount = self.subtotal + self.tax_amount - self.discount_amount
        self.balance_due = self.total_amount - self.amount_paid
        
        self.save()
    
    def finalize(self, user):
        """Finalize the invoice - makes it immutable."""
        if self.status != 'draft':
            raise ValueError("Only draft invoices can be finalized")
        
        self.status = 'finalized'
        self.finalized_by = user
        self.finalized_at = timezone.now()
        self.save()


class InvoiceLineItem(AuditableModel):
    """Individual line item on an invoice."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.CASCADE,
        related_name='line_items'
    )
    charge = models.ForeignKey(
        Charge,
        on_delete=models.PROTECT,
        related_name='invoice_items'
    )
    
    # Copied from charge for historical accuracy
    description = models.CharField(max_length=500)
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    net_amount = models.DecimalField(max_digits=12, decimal_places=2)
    
    # Coding for claims
    cpt_code = models.CharField(max_length=20, blank=True)
    icd_codes = models.JSONField(default=list, blank=True)
    
    # Sequence
    line_number = models.PositiveIntegerField(default=1)
    
    class Meta:
        db_table = 'hms_invoice_line_items'
        indexes = [
            models.Index(fields=['invoice']),
            models.Index(fields=['charge']),
        ]
        ordering = ['line_number']


# =============================================================================
# CLAIMS
# =============================================================================

class InsuranceClaim(VersionedModel):
    """Insurance claim submission."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Claim identification
    claim_number = models.CharField(max_length=50, unique=True)
    
    # Invoice reference
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.PROTECT,
        related_name='claims'
    )
    
    # Insurance
    insurance = models.ForeignKey(
        PatientInsurance,
        on_delete=models.PROTECT,
        related_name='claims'
    )
    
    # Claim amounts
    billed_amount = models.DecimalField(max_digits=12, decimal_places=2)
    allowed_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True
    )
    paid_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    patient_responsibility = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    adjustment_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('draft', 'Draft'),
            ('submitted', 'Submitted'),
            ('accepted', 'Accepted'),
            ('pending', 'Pending Review'),
            ('paid', 'Paid'),
            ('partial', 'Partially Paid'),
            ('denied', 'Denied'),
            ('appealed', 'Appealed'),
            ('void', 'Void'),
        ],
        default='draft'
    )
    
    # Submission details
    submitted_at = models.DateTimeField(null=True, blank=True)
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='submitted_claims'
    )
    
    # Payer response
    payer_claim_number = models.CharField(max_length=100, blank=True)
    adjudicated_at = models.DateTimeField(null=True, blank=True)
    denial_reason = models.TextField(blank=True)
    denial_code = models.CharField(max_length=50, blank=True)
    
    # For electronic claims
    edi_batch_id = models.CharField(max_length=100, blank=True)
    edi_transaction_id = models.CharField(max_length=100, blank=True)
    
    # Notes
    notes = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_insurance_claims'
        indexes = [
            models.Index(fields=['claim_number']),
            models.Index(fields=['invoice']),
            models.Index(fields=['insurance']),
            models.Index(fields=['status']),
            models.Index(fields=['submitted_at']),
        ]
    
    def __str__(self):
        return f"{self.claim_number} - {self.status}"


# =============================================================================
# PAYMENTS
# =============================================================================

class Payment(AuditableModel):
    """Payment receipt."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Payment identification
    receipt_number = models.CharField(max_length=50, unique=True)
    
    # Patient/Visit
    patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.PROTECT,
        related_name='payments'
    )
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='payments'
    )
    
    # Payment details
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payment_date = models.DateField(default=date.today)
    
    # Payment method
    payment_method = models.CharField(
        max_length=30,
        choices=[
            ('cash', 'Cash'),
            ('credit_card', 'Credit Card'),
            ('debit_card', 'Debit Card'),
            ('check', 'Check'),
            ('bank_transfer', 'Bank Transfer'),
            ('insurance', 'Insurance Payment'),
            ('online', 'Online Payment'),
        ]
    )
    
    # Source
    source = models.CharField(
        max_length=20,
        choices=[
            ('patient', 'Patient'),
            ('insurance', 'Insurance'),
            ('employer', 'Employer'),
            ('other', 'Other'),
        ],
        default='patient'
    )
    
    # For card payments
    card_last_four = models.CharField(max_length=4, blank=True)
    transaction_reference = models.CharField(max_length=100, blank=True)
    
    # For check payments
    check_number = models.CharField(max_length=50, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)
    
    # For insurance payments
    claim = models.ForeignKey(
        InsuranceClaim,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments'
    )
    eob_reference = models.CharField(
        max_length=100,
        blank=True,
        help_text="Explanation of Benefits reference"
    )
    
    # Received by
    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='received_payments'
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('pending', 'Pending'),
            ('completed', 'Completed'),
            ('failed', 'Failed'),
            ('refunded', 'Refunded'),
            ('void', 'Void'),
        ],
        default='completed'
    )
    
    # Notes
    notes = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_payments'
        indexes = [
            models.Index(fields=['receipt_number']),
            models.Index(fields=['patient']),
            models.Index(fields=['invoice']),
            models.Index(fields=['payment_date']),
            models.Index(fields=['status']),
        ]
    
    def __str__(self):
        return f"{self.receipt_number} - {self.amount}"
    
    @classmethod
    def generate_receipt_number(cls, hospital):
        """Generate unique receipt number."""
        today = date.today()
        date_part = today.strftime('%Y%m%d')
        
        count = cls.objects.filter(
            created_at__date=today
        ).count() + 1
        
        return f"RCP-{date_part}-{count:06d}"


class PaymentAllocation(models.Model):
    """Allocation of payment to specific charges."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    payment = models.ForeignKey(
        Payment,
        on_delete=models.CASCADE,
        related_name='allocations'
    )
    charge = models.ForeignKey(
        Charge,
        on_delete=models.PROTECT,
        related_name='payment_allocations'
    )
    
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    
    class Meta:
        db_table = 'hms_payment_allocations'
        indexes = [
            models.Index(fields=['payment']),
            models.Index(fields=['charge']),
        ]


class Adjustment(VersionedModel):
    """Invoice/charge adjustments - write-offs, discounts, etc."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Adjustment identification
    adjustment_number = models.CharField(max_length=50, unique=True)
    
    # Target
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='adjustments'
    )
    charge = models.ForeignKey(
        Charge,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='adjustments'
    )
    
    # Adjustment details
    adjustment_type = models.CharField(
        max_length=30,
        choices=[
            ('discount', 'Discount'),
            ('write_off', 'Write-Off'),
            ('insurance_adj', 'Insurance Adjustment'),
            ('contractual', 'Contractual Adjustment'),
            ('charity', 'Charity'),
            ('correction', 'Correction'),
            ('refund', 'Refund'),
        ]
    )
    
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reason = models.TextField()
    
    # Authorization
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='approved_adjustments'
    )
    approved_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'hms_adjustments'
        indexes = [
            models.Index(fields=['adjustment_number']),
            models.Index(fields=['invoice']),
            models.Index(fields=['charge']),
            models.Index(fields=['adjustment_type']),
        ]


# =============================================================================
# PACKAGES
# =============================================================================

class Package(AuditableModel):
    """Bundled service packages."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='packages'
    )
    
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    # Pricing
    package_price = models.DecimalField(max_digits=12, decimal_places=2)
    
    # Validity
    valid_from = models.DateField()
    valid_to = models.DateField(null=True, blank=True)
    
    # Applicability
    applicable_departments = models.ManyToManyField(
        Department,
        related_name='packages',
        blank=True
    )
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_packages'
        unique_together = ['hospital', 'code']
        indexes = [
            models.Index(fields=['hospital', 'code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class PackageItem(models.Model):
    """Items included in a package."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    package = models.ForeignKey(
        Package,
        on_delete=models.CASCADE,
        related_name='items'
    )
    service = models.ForeignKey(
        Service,
        on_delete=models.PROTECT,
        related_name='package_items'
    )
    
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=1)
    
    class Meta:
        db_table = 'hms_package_items'
        indexes = [
            models.Index(fields=['package']),
        ]
