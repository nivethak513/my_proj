from django.contrib import admin

from .models import ImagingModality, RadiologyProcedure, RadiologyOrder, RadiologyReport


@admin.register(ImagingModality)
class ImagingModalityAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'modality_type', 'department', 'is_active')
    list_filter = ('modality_type', 'is_active', 'department')
    search_fields = ('code', 'name')


@admin.register(RadiologyProcedure)
class RadiologyProcedureAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'modality_type', 'is_active')
    list_filter = ('modality_type', 'is_active')
    search_fields = ('code', 'name')


@admin.register(RadiologyOrder)
class RadiologyOrderAdmin(admin.ModelAdmin):
    list_display = (
        'order_number', 'patient', 'modality', 'procedure_name',
        'status', 'priority', 'ordered_at'
    )
    list_filter = ('status', 'priority', 'modality', 'ordering_department', 'hospital')
    search_fields = ('order_number', 'accession_number', 'patient__mrn', 'patient__first_name', 'patient__last_name')
    ordering = ('-ordered_at',)


@admin.register(RadiologyReport)
class RadiologyReportAdmin(admin.ModelAdmin):
    list_display = ('order', 'status', 'reported_by', 'reported_at', 'verified_at')
    list_filter = ('status',)
    search_fields = ('order__order_number',)
