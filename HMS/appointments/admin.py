from django.contrib import admin
from .models import Appointment, AppointmentScheduleSettings


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'start_time',
        'end_time',
        'patient',
        'department',
        'hospital',
        'status',
        'assigned_to',
        'created_at',
    )
    list_display_links = ('start_time',)
    list_filter = ('status', 'department', 'hospital')
    search_fields = (
        'patient__first_name',
        'patient__last_name',
        'patient__mrn',
        'reason',
        'notes',
    )
    raw_id_fields = ('patient', 'assigned_to')
    date_hierarchy = 'start_time'
    readonly_fields = ('id', 'created_at', 'updated_at', 'created_by', 'updated_by')
    ordering = ('-start_time',)

    fieldsets = (
        (None, {
            'fields': ('id', 'patient', 'hospital', 'department', 'assigned_to'),
        }),
        ('Time', {
            'fields': ('start_time', 'end_time'),
        }),
        ('Status & Notes', {
            'fields': ('status', 'reason', 'notes'),
        }),
        ('Audit', {
            'fields': ('created_at', 'updated_at', 'created_by', 'updated_by'),
            'classes': ('collapse',),
        }),
    )

    def get_readonly_fields(self, request, obj=None):
        readonly = list(super().get_readonly_fields(request, obj))
        if obj is None:
            if 'id' in readonly:
                readonly.remove('id')
        return readonly

    def get_fieldsets(self, request, obj=None):
        fieldsets = super().get_fieldsets(request, obj)
        if obj is None:
            # On add, omit id from display (auto-generated)
            return tuple(
                (name, {**opts, 'fields': tuple(f for f in opts['fields'] if f != 'id')})
                for name, opts in fieldsets
            )
        return fieldsets


@admin.register(AppointmentScheduleSettings)
class AppointmentScheduleSettingsAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'name',
        'hospital',
        'slot_duration_minutes',
        'day_start_hour',
        'day_end_hour',
        'is_active',
    )
    list_display_links = ('name',)
    list_filter = ('is_active', 'hospital')
    search_fields = ('name', 'hospital__name')
    ordering = ('hospital', 'name')
    readonly_fields = ('id',)

    fieldsets = (
        (None, {
            'fields': ('id', 'name', 'hospital', 'is_active'),
        }),
        ('Calendar', {
            'fields': ('slot_duration_minutes', 'day_start_hour', 'day_end_hour'),
            'description': 'These values drive the frontend calendar (slot length and working hours).',
        }),
    )
