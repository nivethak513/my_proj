from django.contrib import admin

from .models import Visit, BedAllocation, Transfer, Discharge


@admin.register(Visit)
class VisitAdmin(admin.ModelAdmin):
    list_display = (
        'visit_number', 'patient', 'visit_type', 'status',
        'visit_date', 'department', 'hospital', 'created_at'
    )
    list_filter = ('visit_type', 'status', 'department', 'hospital')
    search_fields = ('visit_number', 'barcode_id', 'patient__mrn', 'patient__first_name', 'patient__last_name')
    ordering = ('-visit_date',)


@admin.register(BedAllocation)
class BedAllocationAdmin(admin.ModelAdmin):
    list_display = ('visit', 'bed', 'is_current', 'allocated_at', 'released_at')
    list_filter = ('is_current',)
    search_fields = ('visit__visit_number', 'bed__bed_number')


@admin.register(Transfer)
class TransferAdmin(admin.ModelAdmin):
    list_display = (
        'visit', 'from_department', 'to_department',
        'status', 'requested_at', 'transferred_at'
    )
    list_filter = ('status', 'from_department', 'to_department')
    search_fields = ('visit__visit_number',)


@admin.register(Discharge)
class DischargeAdmin(admin.ModelAdmin):
    list_display = ('visit', 'discharge_type', 'discharge_date', 'discharged_by')
    list_filter = ('discharge_type',)
    search_fields = ('visit__visit_number', 'visit__patient__mrn')
