"""
Core models for HMS (Hospital Management System).

Contains:
- Custom User model with role-based access control
- Hospital, Department, Ward, Bed master data
- Audit logging infrastructure
- Base model classes with versioning support
"""

import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.utils import timezone
from django.conf import settings


# =============================================================================
# BASE MODELS
# =============================================================================

class TimeStampedModel(models.Model):
    """Abstract base model with created/updated timestamps."""
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        abstract = True


class SoftDeleteManager(models.Manager):
    """Manager that filters out soft-deleted records by default."""
    
    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False)
    
    def all_with_deleted(self):
        return super().get_queryset()
    
    def deleted_only(self):
        return super().get_queryset().filter(is_deleted=True)


class SoftDeleteModel(TimeStampedModel):
    """Abstract model with soft delete support (no hard deletes for clinical safety)."""
    is_deleted = models.BooleanField(default=False, db_index=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    deleted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+'
    )
    
    objects = SoftDeleteManager()
    all_objects = models.Manager()
    
    class Meta:
        abstract = True
    
    def soft_delete(self, user=None):
        """Perform soft delete instead of hard delete."""
        self.is_deleted = True
        self.deleted_at = timezone.now()
        self.deleted_by = user
        self.save(update_fields=['is_deleted', 'deleted_at', 'deleted_by', 'updated_at'])
    
    def restore(self):
        """Restore a soft-deleted record."""
        self.is_deleted = False
        self.deleted_at = None
        self.deleted_by = None
        self.save(update_fields=['is_deleted', 'deleted_at', 'deleted_by', 'updated_at'])


class VersionedModel(SoftDeleteModel):
    """
    Abstract model for clinical data that requires versioning.
    No in-place updates - each change creates a new version.
    """
    version = models.PositiveIntegerField(default=1)
    is_current = models.BooleanField(default=True, db_index=True)
    version_parent = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='versions'
    )
    version_note = models.TextField(blank=True, help_text="Reason for version change")
    
    class Meta:
        abstract = True
    
    def create_new_version(self, user=None, note=""):
        """Create a new version of this record."""
        # Mark current version as not current
        self.is_current = False
        self.save(update_fields=['is_current', 'updated_at'])
        
        # Create new version
        self.pk = None
        self.version += 1
        self.is_current = True
        self.version_parent = self.__class__.objects.get(pk=self._state.db_pk)
        self.version_note = note
        self.save()
        
        return self


class AuditableModel(SoftDeleteModel):
    """Abstract model with full audit trail support."""
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='+'
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='+'
    )
    
    class Meta:
        abstract = True


# =============================================================================
# USER & AUTHENTICATION
# =============================================================================

class UserManager(BaseUserManager):
    """Custom user manager for HMS users."""
    
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', UserRole.SUPER_ADMIN)
        return self.create_user(email, password, **extra_fields)


class UserRole(models.TextChoices):
    """User roles for RBAC."""
    DOCTOR = 'doctor', 'Doctor'
    NURSE = 'nurse', 'Nurse'
    LAB_TECHNICIAN = 'lab_technician', 'Lab Technician'
    RADIOLOGIST = 'radiologist', 'Radiologist'
    PHARMACIST = 'pharmacist', 'Pharmacist'
    BILLING = 'billing', 'Billing Staff'
    RECEPTIONIST = 'receptionist', 'Receptionist'
    ADMIN = 'admin', 'Administrator'
    SUPER_ADMIN = 'super_admin', 'Super Administrator'


class User(AbstractUser):
    """Custom User model for HMS with role-based access control."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = None  # Remove username, use email instead
    email = models.EmailField(unique=True)
    
    # Role & Access Control
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.ADMIN
    )
    
    # Employee Information
    employee_id = models.CharField(max_length=50, unique=True, null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    
    # Department & Ward Assignment
    hospital = models.ForeignKey(
        'Hospital',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='staff'
    )
    department = models.ForeignKey(
        'Department',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='staff'
    )
    
    # Shift Information (for ABAC)
    current_shift = models.CharField(max_length=20, blank=True)
    
    # Profile Picture
    profile_picture = models.ImageField(
        upload_to='profile_pictures/',
        null=True,
        blank=True,
        help_text='User profile picture'
    )
    
    # Security
    is_active = models.BooleanField(default=True)
    last_password_change = models.DateTimeField(null=True, blank=True)
    failed_login_attempts = models.PositiveIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    objects = UserManager()
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']
    
    class Meta:
        db_table = 'hms_users'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['role']),
            models.Index(fields=['hospital', 'department']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.get_full_name()} ({self.role})"
    
    def get_full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.email
    
    def has_permission(self, permission_code):
        """Check if user has a specific permission."""
        return self.permissions.filter(
            permission__code=permission_code,
            is_active=True
        ).exists()
    
    def can_access_department(self, department_id):
        """Check if user can access a specific department."""
        if self.role == UserRole.SUPER_ADMIN:
            return True
        if self.department_id == department_id:
            return True
        # Check additional department access
        return self.department_access.filter(
            department_id=department_id,
            is_active=True
        ).exists()


class Permission(models.Model):

    """Permission definitions for fine-grained access control."""
    code = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    module = models.CharField(max_length=50)  # e.g., 'patients', 'laboratory', 'billing'
    
    class Meta:
        db_table = 'hms_permissions'
        ordering = ['module', 'code']
    
    def __str__(self):
        return f"{self.module}:{self.code}"


class UserPermission(models.Model):
    """User-specific permissions (RBAC + ABAC)."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='permissions')
    permission = models.ForeignKey(Permission, on_delete=models.CASCADE)
    is_active = models.BooleanField(default=True)
    granted_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='granted_permissions'
    )
    granted_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    
    # Attribute-based restrictions
    department_restriction = models.ForeignKey(
        'Department',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    shift_restriction = models.CharField(max_length=20, blank=True)
    
    class Meta:
        db_table = 'hms_user_permissions'
        unique_together = ['user', 'permission']


class DepartmentAccess(models.Model):
    """Additional department access for users (ABAC)."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='department_access')
    department = models.ForeignKey('Department', on_delete=models.CASCADE)
    is_active = models.BooleanField(default=True)
    access_level = models.CharField(
        max_length=20,
        choices=[
            ('read', 'Read Only'),
            ('write', 'Read & Write'),
            ('admin', 'Full Access'),
        ],
        default='read'
    )
    granted_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='+'
    )
    granted_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'hms_department_access'
        unique_together = ['user', 'department']


# =============================================================================
# MASTER DATA
# =============================================================================

class Hospital(AuditableModel):
    """Hospital/Facility master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    address = models.TextField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    country = models.CharField(max_length=100, default='USA')
    postal_code = models.CharField(max_length=20)
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    
    # Licensing
    license_number = models.CharField(max_length=100, blank=True)
    license_expiry = models.DateField(null=True, blank=True)
    
    # Settings
    is_active = models.BooleanField(default=True)
    timezone = models.CharField(max_length=50, default='UTC')
    
    class Meta:
        db_table = 'hms_hospitals'
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class Department(AuditableModel):
    """Department master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='departments'
    )
    code = models.CharField(max_length=20)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    # Department Type
    department_type = models.CharField(
        max_length=50,
        choices=[
            ('clinical', 'Clinical'),
            ('laboratory', 'Laboratory'),
            ('radiology', 'Radiology'),
            ('pharmacy', 'Pharmacy'),
            ('emergency', 'Emergency'),
            ('icu', 'ICU'),
            ('ot', 'Operation Theatre'),
            ('administrative', 'Administrative'),
        ]
    )
    
    # Hierarchy
    parent_department = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sub_departments'
    )
    
    # Contact
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    location = models.CharField(max_length=100, blank=True)
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_departments'
        unique_together = ['hospital', 'code']
        indexes = [
            models.Index(fields=['hospital', 'code']),
            models.Index(fields=['department_type']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.hospital.code}:{self.code} - {self.name}"


class Ward(AuditableModel):
    """Ward master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    department = models.ForeignKey(
        Department,
        on_delete=models.CASCADE,
        related_name='wards'
    )
    code = models.CharField(max_length=20)
    name = models.CharField(max_length=200)
    
    ward_type = models.CharField(
        max_length=50,
        choices=[
            ('general', 'General'),
            ('private', 'Private'),
            ('semi_private', 'Semi-Private'),
            ('icu', 'ICU'),
            ('nicu', 'NICU'),
            ('picu', 'PICU'),
            ('isolation', 'Isolation'),
        ]
    )
    
    floor = models.CharField(max_length=20, blank=True)
    building = models.CharField(max_length=50, blank=True)
    capacity = models.PositiveIntegerField(default=0)
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_wards'
        unique_together = ['department', 'code']
        indexes = [
            models.Index(fields=['department', 'code']),
            models.Index(fields=['ward_type']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.department.code}:{self.code} - {self.name}"


class Bed(AuditableModel):
    """Bed master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ward = models.ForeignKey(Ward, on_delete=models.CASCADE, related_name='beds')
    bed_number = models.CharField(max_length=20)
    
    bed_type = models.CharField(
        max_length=50,
        choices=[
            ('standard', 'Standard'),
            ('electric', 'Electric'),
            ('icu', 'ICU'),
            ('bariatric', 'Bariatric'),
            ('pediatric', 'Pediatric'),
            ('labor', 'Labor/Delivery'),
        ]
    )
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=[
            ('available', 'Available'),
            ('occupied', 'Occupied'),
            ('reserved', 'Reserved'),
            ('maintenance', 'Under Maintenance'),
            ('cleaning', 'Cleaning'),
        ],
        default='available'
    )
    
    # Current Occupant (for quick lookup)
    current_patient = models.ForeignKey(
        'patients.Patient',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='current_bed'
    )
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_beds'
        unique_together = ['ward', 'bed_number']
        indexes = [
            models.Index(fields=['ward', 'bed_number']),
            models.Index(fields=['status']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.ward.code}:{self.bed_number}"


class Service(AuditableModel):
    """Service/Procedure master data."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        related_name='services'
    )
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    service_type = models.CharField(
        max_length=50,
        choices=[
            ('consultation', 'Consultation'),
            ('procedure', 'Procedure'),
            ('lab_test', 'Lab Test'),
            ('imaging', 'Imaging'),
            ('pharmacy', 'Pharmacy'),
            ('room', 'Room Charges'),
            ('nursing', 'Nursing'),
            ('other', 'Other'),
        ]
    )
    
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='services'
    )
    
    # Standard Codes
    cpt_code = models.CharField(max_length=20, blank=True, help_text="CPT Code")
    icd_code = models.CharField(max_length=20, blank=True, help_text="ICD-10 Code")
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'hms_services'
        unique_together = ['hospital', 'code']
        indexes = [
            models.Index(fields=['hospital', 'code']),
            models.Index(fields=['service_type']),
            models.Index(fields=['cpt_code']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class ServicePrice(AuditableModel):
    """Service pricing with effective dates."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    service = models.ForeignKey(Service, on_delete=models.CASCADE, related_name='prices')
    
    price = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')
    
    effective_from = models.DateField()
    effective_to = models.DateField(null=True, blank=True)
    
    # Price Category (for different patient types)
    category = models.CharField(
        max_length=50,
        choices=[
            ('standard', 'Standard'),
            ('insurance', 'Insurance'),
            ('government', 'Government'),
            ('corporate', 'Corporate'),
            ('charity', 'Charity'),
        ],
        default='standard'
    )
    
    class Meta:
        db_table = 'hms_service_prices'
        indexes = [
            models.Index(fields=['service', 'effective_from']),
            models.Index(fields=['category']),
        ]


# =============================================================================
# AUDIT LOG
# =============================================================================

class AuditLog(models.Model):
    """
    Immutable audit log for all system activities.
    HIPAA/GDPR compliant - append-only, non-deletable.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Who
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='audit_logs'
    )
    user_email = models.EmailField()  # Stored separately in case user is deleted
    user_role = models.CharField(max_length=50)
    
    # When
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    
    # What
    action = models.CharField(
        max_length=20,
        choices=[
            ('create', 'Create'),
            ('read', 'Read'),
            ('update', 'Update'),
            ('delete', 'Delete'),
            ('login', 'Login'),
            ('logout', 'Logout'),
            ('export', 'Export'),
            ('print', 'Print'),
        ]
    )
    
    # Target
    model_name = models.CharField(max_length=100)
    object_id = models.CharField(max_length=100, blank=True)
    object_repr = models.CharField(max_length=500, blank=True)
    
    # Changes
    before_state = models.JSONField(null=True, blank=True)
    after_state = models.JSONField(null=True, blank=True)
    
    # Context
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    session_id = models.CharField(max_length=100, blank=True)
    
    # Additional metadata
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    
    # Query intent for table access logging
    query_intent = models.CharField(max_length=500, blank=True)
    
    class Meta:
        db_table = 'hms_audit_logs'
        indexes = [
            models.Index(fields=['timestamp']),
            models.Index(fields=['user']),
            models.Index(fields=['action']),
            models.Index(fields=['model_name']),
            models.Index(fields=['hospital', 'timestamp']),
        ]
        # Prevent any modifications
        managed = True
    
    def save(self, *args, **kwargs):
        # Only allow creation, not updates
        if self.pk and AuditLog.objects.filter(pk=self.pk).exists():
            raise ValueError("Audit logs are immutable and cannot be modified")
        super().save(*args, **kwargs)
    
    def delete(self, *args, **kwargs):
        raise ValueError("Audit logs cannot be deleted")
    
    def __str__(self):
        return f"{self.timestamp} | {self.user_email} | {self.action} | {self.model_name}"


# =============================================================================
# SYSTEM CONFIGURATION
# =============================================================================

class SystemConfig(AuditableModel):
    """System-wide configuration settings."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    hospital = models.ForeignKey(
        Hospital,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='configs'
    )
    key = models.CharField(max_length=100)
    value = models.JSONField()
    description = models.TextField(blank=True)
    
    class Meta:
        db_table = 'hms_system_config'
        unique_together = ['hospital', 'key']
    
    def __str__(self):
        hospital_code = self.hospital.code if self.hospital else 'GLOBAL'
        return f"{hospital_code}:{self.key}"


class UserPreference(models.Model):
    """
    User-specific preferences for UI settings.
    Stored in database for cross-device persistence.
    Also synced to localStorage for high performance.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='preferences'
    )
    
    # Table preferences
    table_page_size = models.PositiveIntegerField(default=10)
    
    # UI preferences (stored as JSON for flexibility)
    ui_settings = models.JSONField(default=dict, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'hms_user_preferences'
    
    def __str__(self):
        return f"Preferences for {self.user.email}"
    
    @classmethod
    def get_or_create_for_user(cls, user):
        """Get or create preferences for a user."""
        prefs, created = cls.objects.get_or_create(user=user)
        return prefs


class ApplicationSettings(models.Model):
    """
    Global application settings.
    Uses singleton pattern - only one row should exist.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # ==========================================================================
    # Application Settings
    # ==========================================================================
    enable_keyboard_shortcuts = models.BooleanField(
        default=True,
        verbose_name='Enable Keyboard Shortcuts',
        help_text='Enable keyboard shortcuts throughout the application'
    )
    auto_logout_minutes = models.PositiveIntegerField(
        default=30,
        verbose_name='Auto Logout After Idle (minutes)',
        help_text='Automatically log out users after being idle for this many minutes. Set to 0 to disable.'
    )
    
    # ==========================================================================
    # Date & Time Format Settings
    # ==========================================================================
    DATE_FORMAT_CHOICES = [
        ('DD/MM/YYYY', 'DD/MM/YYYY (31/12/2025)'),
        ('MM/DD/YYYY', 'MM/DD/YYYY (12/31/2025)'),
        ('YYYY-MM-DD', 'YYYY-MM-DD (2025-12-31)'),
        ('DD-MM-YYYY', 'DD-MM-YYYY (31-12-2025)'),
        ('DD MMM YYYY', 'DD MMM YYYY (31 Dec 2025)'),
        ('MMM DD, YYYY', 'MMM DD, YYYY (Dec 31, 2025)'),
        ('YYYY/MM/DD', 'YYYY/MM/DD (2025/12/31)'),
    ]
    
    TIME_FORMAT_CHOICES = [
        ('HH:mm', '24-hour (14:30)'),
        ('HH:mm:ss', '24-hour with seconds (14:30:45)'),
        ('hh:mm A', '12-hour (02:30 PM)'),
        ('hh:mm:ss A', '12-hour with seconds (02:30:45 PM)'),
    ]
    
    date_format = models.CharField(
        max_length=20,
        choices=DATE_FORMAT_CHOICES,
        default='DD/MM/YYYY',
        verbose_name='Date Format',
        help_text='Format for displaying dates throughout the application'
    )
    time_format = models.CharField(
        max_length=20,
        choices=TIME_FORMAT_CHOICES,
        default='HH:mm',
        verbose_name='Time Format',
        help_text='Format for displaying times throughout the application'
    )

    # ==========================================================================
    # Barcode Settings
    # ==========================================================================
    BARCODE_FORMAT_CHOICES = [
        ('code128', 'Code 128'),
        ('code39', 'Code 39'),
        ('ean13', 'EAN-13'),
        ('qr', 'QR Code'),
    ]

    barcode_format = models.CharField(
        max_length=20,
        choices=BARCODE_FORMAT_CHOICES,
        default='code128',
        verbose_name='Barcode Format',
        help_text='Barcode format for patient identifiers'
    )
    barcode_length = models.PositiveIntegerField(
        default=8,
        verbose_name='Barcode Length',
        help_text='Length of the numeric portion of the barcode'
    )
    barcode_prefix = models.CharField(
        max_length=20,
        default='PAT',
        blank=True,
        verbose_name='Barcode Prefix',
        help_text='Prefix for barcode values (optional)'
    )
    barcode_separator = models.CharField(
        max_length=5,
        default='-',
        blank=True,
        verbose_name='Barcode Separator',
        help_text='Separator between prefix and number (optional)'
    )
    barcode_start_number = models.PositiveIntegerField(
        default=1,
        verbose_name='Starting Number',
        help_text='Starting sequence number for barcode generation'
    )
    barcode_leading_zeros = models.BooleanField(
        default=True,
        verbose_name='Leading Zeros',
        help_text='Pad numeric portion with leading zeros to match length'
    )

    # ==========================================================================
    # Visit Number Settings
    # ==========================================================================
    VISIT_FORMAT_CHOICES = [
        ('sequential', 'Sequential Number'),
        ('date_based', 'Date-Based (YYYYMMDD-SEQ)'),
        ('hospital_date', 'Hospital + Date (HOSP-YYYYMMDD-SEQ)'),
    ]

    visit_nr_format = models.CharField(
        max_length=20,
        choices=VISIT_FORMAT_CHOICES,
        default='hospital_date',
        verbose_name='Visit Format',
        help_text='Format for generating visit numbers'
    )
    visit_nr_length = models.PositiveIntegerField(
        default=5,
        verbose_name='Visit Nr Length',
        help_text='Length of the numeric portion of the visit number'
    )
    visit_nr_prefix = models.CharField(
        max_length=20,
        default='V',
        blank=True,
        verbose_name='Visit Nr Prefix',
        help_text='Prefix for visit numbers (optional)'
    )
    visit_nr_separator = models.CharField(
        max_length=5,
        default='-',
        blank=True,
        verbose_name='Visit Nr Separator',
        help_text='Separator between prefix and number (optional)'
    )
    visit_nr_start_number = models.PositiveIntegerField(
        default=1,
        verbose_name='Starting Number',
        help_text='Starting sequence number for visit number generation'
    )
    visit_nr_leading_zeros = models.BooleanField(
        default=True,
        verbose_name='Leading Zeros',
        help_text='Pad numeric portion with leading zeros to match length'
    )

    
    # Metadata
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='settings_updates'
    )
    
    class Meta:
        db_table = 'hms_application_settings'
        verbose_name = 'Application Settings'
        verbose_name_plural = 'Application Settings'
    
    def __str__(self):
        return "Application Settings"
    
    def save(self, *args, **kwargs):
        # Ensure singleton - only one row can exist
        if not self.pk and ApplicationSettings.objects.exists():
            existing = ApplicationSettings.objects.first()
            self.pk = existing.pk
        super().save(*args, **kwargs)
    
    @classmethod
    def get_settings(cls):
        """
        Get or create the singleton settings instance.
        Returns the settings object with all current values.
        """
        settings, created = cls.objects.get_or_create(
            defaults={
                'enable_keyboard_shortcuts': True,
                'auto_logout_minutes': 30,
                'date_format': 'DD/MM/YYYY',
                'time_format': 'HH:mm',
                'barcode_format': 'code128',
                'barcode_length': 8,
                'barcode_prefix': 'PAT',
                'barcode_separator': '-',
                'barcode_start_number': 1,
                'barcode_leading_zeros': True,
                'visit_nr_format': 'hospital_date',
                'visit_nr_length': 5,
                'visit_nr_prefix': 'V',
                'visit_nr_separator': '-',
                'visit_nr_start_number': 1,
                'visit_nr_leading_zeros': True,
            }
        )
        return settings
    
    @classmethod
    def get_settings_dict(cls):
        """
        Get settings as a dictionary for JSON serialization.
        """
        settings = cls.get_settings()
        return {
            'enable_keyboard_shortcuts': settings.enable_keyboard_shortcuts,
            'auto_logout_minutes': settings.auto_logout_minutes,
            'date_format': settings.date_format,
            'time_format': settings.time_format,
            'datetime_format': f"{settings.date_format} {settings.time_format}",
            'barcode_format': settings.barcode_format,
            'barcode_length': settings.barcode_length,
            'barcode_prefix': settings.barcode_prefix,
            'barcode_separator': settings.barcode_separator,
            'barcode_start_number': settings.barcode_start_number,
            'barcode_leading_zeros': settings.barcode_leading_zeros,
            'visit_nr_format': settings.visit_nr_format,
            'visit_nr_length': settings.visit_nr_length,
            'visit_nr_prefix': settings.visit_nr_prefix,
            'visit_nr_separator': settings.visit_nr_separator,
            'visit_nr_start_number': settings.visit_nr_start_number,
            'visit_nr_leading_zeros': settings.visit_nr_leading_zeros,
        }

