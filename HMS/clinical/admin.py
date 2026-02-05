from django.contrib import admin

from .models import (
    ClinicalNote,
    Diagnosis,
    Medication,
    MedicationOrder,
    PatientDiagnosis,
    PatientProcedure,
    Procedure,
    VitalSign,
)


@admin.register(ClinicalNote)
class ClinicalNoteAdmin(admin.ModelAdmin):
    list_display = ('note_datetime', 'note_type', 'status', 'patient', 'visit', 'author')
    list_filter = ('note_type', 'status', 'department')
    search_fields = ('title', 'patient__first_name', 'patient__last_name', 'visit__visit_number')
    ordering = ('-note_datetime',)


@admin.register(VitalSign)
class VitalSignAdmin(admin.ModelAdmin):
    list_display = ('observed_at', 'patient', 'visit', 'temperature', 'pulse', 'blood_pressure_systolic')
    list_filter = ('observation_date',)
    search_fields = ('patient__first_name', 'patient__last_name', 'visit__visit_number')
    ordering = ('-observed_at',)


@admin.register(PatientDiagnosis)
class PatientDiagnosisAdmin(admin.ModelAdmin):
    list_display = ('diagnosed_at', 'patient', 'visit', 'diagnosis', 'diagnosis_type', 'clinical_status')
    list_filter = ('diagnosis_type', 'clinical_status')
    search_fields = ('patient__first_name', 'patient__last_name', 'diagnosis__code')
    ordering = ('-diagnosed_at',)


@admin.register(PatientProcedure)
class PatientProcedureAdmin(admin.ModelAdmin):
    list_display = ('procedure_date', 'patient', 'visit', 'procedure', 'status')
    list_filter = ('status',)
    search_fields = ('patient__first_name', 'patient__last_name', 'procedure__code')
    ordering = ('-procedure_date',)


@admin.register(MedicationOrder)
class MedicationOrderAdmin(admin.ModelAdmin):
    list_display = ('order_number', 'patient', 'visit', 'medication', 'status', 'ordered_at')
    list_filter = ('status', 'priority')
    search_fields = ('order_number', 'patient__first_name', 'patient__last_name', 'medication__generic_name')
    ordering = ('-ordered_at',)


@admin.register(Diagnosis)
class DiagnosisAdmin(admin.ModelAdmin):
    list_display = ('code', 'short_description', 'category', 'is_active')
    list_filter = ('category', 'is_active')
    search_fields = ('code', 'short_description', 'description')
    ordering = ('code',)


@admin.register(Procedure)
class ProcedureAdmin(admin.ModelAdmin):
    list_display = ('code', 'short_description', 'category', 'is_active')
    list_filter = ('category', 'is_active')
    search_fields = ('code', 'short_description', 'description')
    ordering = ('code',)


@admin.register(Medication)
class MedicationAdmin(admin.ModelAdmin):
    list_display = ('generic_name', 'brand_name', 'form', 'strength', 'is_active')
    list_filter = ('form', 'is_active')
    search_fields = ('generic_name', 'brand_name', 'drug_class')
    ordering = ('generic_name',)
