from django.contrib import admin

from .models import TokenSequence, PatientToken


@admin.register(TokenSequence)
class TokenSequenceAdmin(admin.ModelAdmin):
    list_display = ('hospital', 'department', 'date', 'current_number')
    list_filter = ('hospital', 'department', 'date')
    search_fields = ('department__name', 'hospital__name')


@admin.register(PatientToken)
class PatientTokenAdmin(admin.ModelAdmin):
    list_display = (
        'token_number', 'patient', 'department', 'status',
        'priority', 'token_date', 'issued_at'
    )
    list_filter = ('status', 'priority', 'department', 'token_date')
    search_fields = ('token_number', 'patient__mrn', 'patient__first_name', 'patient__last_name')
    ordering = ('-issued_at',)
