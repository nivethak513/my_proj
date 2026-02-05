"""
HMS Administration Configuration
Custom admin site with User management and all core models organized into logical sections.
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _

from .models import (
    User,
    Hospital,
    Department,
    Ward,
    Bed,
    AuditLog,
    SystemConfig,
    ApplicationSettings,
    UserPreference,
)

# Customize admin site header
admin.site.site_header = 'HMS Administration'
admin.site.site_title = 'HMS Admin'
admin.site.index_title = 'Hospital Management System'


# =============================================================================
# PROXY MODELS FOR ADMIN GROUPING
# =============================================================================

class SettingsSystemConfig(SystemConfig):
    """Proxy model to display SystemConfig under Settings app."""
    class Meta:
        proxy = True
        app_label = 'settings'
        verbose_name = 'System Config'
        verbose_name_plural = 'System Configs'


class SettingsApplicationSettings(ApplicationSettings):
    """Proxy model to display ApplicationSettings under Settings app."""
    class Meta:
        proxy = True
        app_label = 'settings'
        verbose_name = 'Application Settings'
        verbose_name_plural = 'Application Settings'


class SettingsUserPreference(UserPreference):
    """Proxy model to display UserPreference under Settings app."""
    class Meta:
        proxy = True
        app_label = 'settings'
        verbose_name = 'User Preference'
        verbose_name_plural = 'User Preferences'


class FacilityHospital(Hospital):
    """Proxy model to display Hospital under Facility Management app."""
    class Meta:
        proxy = True
        app_label = 'facility'
        verbose_name = 'Hospital'
        verbose_name_plural = 'Hospitals'


class FacilityDepartment(Department):
    """Proxy model to display Department under Facility Management app."""
    class Meta:
        proxy = True
        app_label = 'facility'
        verbose_name = 'Department'
        verbose_name_plural = 'Departments'


class FacilityWard(Ward):
    """Proxy model to display Ward under Facility Management app."""
    class Meta:
        proxy = True
        app_label = 'facility'
        verbose_name = 'Ward'
        verbose_name_plural = 'Wards'


class FacilityBed(Bed):
    """Proxy model to display Bed under Facility Management app."""
    class Meta:
        proxy = True
        app_label = 'facility'
        verbose_name = 'Bed'
        verbose_name_plural = 'Beds'


# =============================================================================
# USER ADMIN
# =============================================================================

class UserAdmin(BaseUserAdmin):
    """Custom User admin with role and hospital fields"""
    list_display = ('email', 'first_name', 'last_name', 'role', 'hospital', 'department', 'is_active', 'is_staff')
    list_filter = ('role', 'is_active', 'is_staff', 'hospital', 'department')
    search_fields = ('email', 'first_name', 'last_name', 'employee_id')
    ordering = ('email',)
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        (_('Personal Info'), {'fields': ('first_name', 'last_name', 'employee_id', 'phone')}),
        (_('Organization'), {'fields': ('hospital', 'department', 'role')}),
        (_('Permissions'), {
            'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions'),
        }),
        (_('Important dates'), {'fields': ('last_login', 'date_joined')}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'password1', 'password2', 'role', 'hospital'),
        }),
    )


# =============================================================================
# FACILITY MANAGEMENT ADMINS
# =============================================================================

@admin.register(FacilityHospital)
class FacilityHospitalAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'license_number', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('name', 'code', 'license_number')
    ordering = ('name',)


@admin.register(FacilityDepartment)
class FacilityDepartmentAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'hospital', 'department_type', 'is_active')
    list_filter = ('hospital', 'department_type', 'is_active')
    search_fields = ('name', 'code')
    ordering = ('hospital', 'name')


@admin.register(FacilityWard)
class FacilityWardAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'department', 'ward_type', 'capacity', 'is_active')
    list_filter = ('department__hospital', 'department', 'ward_type', 'is_active')
    search_fields = ('name', 'code')
    ordering = ('department', 'name')


@admin.register(FacilityBed)
class FacilityBedAdmin(admin.ModelAdmin):
    list_display = ('bed_number', 'ward', 'bed_type', 'status', 'is_active')
    list_filter = ('ward__department__hospital', 'ward', 'bed_type', 'status', 'is_active')
    search_fields = ('bed_number',)
    ordering = ('ward', 'bed_number')


# =============================================================================
# CORE ADMINS (Audit Log only - User is under Authentication)
# =============================================================================

@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ('timestamp', 'user_email', 'action', 'model_name', 'object_id', 'ip_address')
    list_filter = ('action', 'model_name', 'timestamp')
    search_fields = ('user_email', 'object_id', 'ip_address')
    readonly_fields = ('id', 'timestamp', 'user', 'user_email', 'user_role', 'action', 
                      'model_name', 'object_id', 'object_repr', 'before_state', 'after_state',
                      'ip_address', 'user_agent', 'session_id', 'hospital', 'department', 'query_intent')
    ordering = ('-timestamp',)
    
    def has_add_permission(self, request):
        return False
    
    def has_change_permission(self, request, obj=None):
        return False
    
    def has_delete_permission(self, request, obj=None):
        return False


# =============================================================================
# SETTINGS ADMINS
# =============================================================================

@admin.register(SettingsSystemConfig)
class SettingsSystemConfigAdmin(admin.ModelAdmin):
    list_display = ('key', 'hospital', 'description', 'updated_at')
    list_filter = ('hospital',)
    search_fields = ('key', 'description')
    ordering = ('hospital', 'key')


@admin.register(SettingsApplicationSettings)
class SettingsApplicationSettingsAdmin(admin.ModelAdmin):
    """
    Admin for global application settings.
    Singleton pattern - only one settings record should exist.
    """
    fieldsets = (
        ('Application Settings', {
            'description': 'General application behavior settings',
            'fields': (
                'enable_keyboard_shortcuts',
                'auto_logout_minutes',
            )
        }),
        ('Date & Time Format', {
            'description': 'Configure how dates and times are displayed throughout the application',
            'fields': (
                'date_format',
                'time_format',
            )
        }),
        ('Barcode Settings', {
            'description': 'Configure patient barcode generation',
            'fields': (
                'barcode_format',
                'barcode_length',
                'barcode_prefix',
                'barcode_separator',
                'barcode_start_number',
                'barcode_leading_zeros',
            )
        }),
        ('Visit Number Settings', {
            'description': 'Configure visit number generation',
            'fields': (
                'visit_nr_format',
                'visit_nr_length',
                'visit_nr_prefix',
                'visit_nr_separator',
                'visit_nr_start_number',
                'visit_nr_leading_zeros',
            )
        }),
    )
    
    readonly_fields = ('updated_at', 'updated_by')
    
    def has_add_permission(self, request):
        # Only allow adding if no settings exist yet
        return not ApplicationSettings.objects.exists()
    
    def has_delete_permission(self, request, obj=None):
        # Don't allow deleting the settings
        return False
    
    def save_model(self, request, obj, form, change):
        # Track who made the update
        obj.updated_by = request.user
        super().save_model(request, obj, form, change)
    
    def changelist_view(self, request, extra_context=None):
        # If settings exist, redirect directly to the change page
        if ApplicationSettings.objects.exists():
            obj = ApplicationSettings.objects.first()
            from django.shortcuts import redirect
            return redirect(f'admin:settings_settingsapplicationsettings_change', obj.pk)
        return super().changelist_view(request, extra_context)


@admin.register(SettingsUserPreference)
class SettingsUserPreferenceAdmin(admin.ModelAdmin):
    list_display = ('user', 'table_page_size', 'updated_at')
    search_fields = ('user__email', 'user__first_name', 'user__last_name')
    ordering = ('-updated_at',)
