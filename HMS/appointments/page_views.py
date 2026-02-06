"""Page views for appointments app."""

from django.shortcuts import render
from django.contrib.auth.decorators import login_required

from core.models import Department


@login_required
def appointment_calendar(request):
    """Appointment calendar page with time slots and color-coded availability."""
    departments = Department.objects.filter(is_deleted=False).order_by('name')
    patient_id = request.GET.get('patient', '')
    context = {
        'page_title': 'Appointments',
        'departments': departments,
        'preselected_patient_id': patient_id,
    }
    return render(request, 'appointments/calendar.html', context)
