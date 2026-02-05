"""
Core page views (HTML rendering).
"""

from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse

from .models import Hospital, Department


@login_required
def home(request):
    """Home page / main dashboard."""
    context = {
        'user': request.user,
        'page_title': 'Dashboard',
    }
    return render(request, 'core/home.html', context)


@login_required
def patient_list(request):
    """Patient list page with Tabulator.js table."""
    context = {
        'page_title': 'Patients',
        'api_endpoint': '/api/patients/',
    }
    return render(request, 'patients/list.html', context)


@login_required
def patient_register(request):
    """Patient registration form."""
    context = {
        'page_title': 'Register Patient',
        'hospitals': Hospital.objects.filter(is_deleted=False),
    }
    return render(request, 'patients/register.html', context)


@login_required
def patient_detail(request, pk):
    """Patient detail page."""
    from patients.models import Patient
    
    patient = get_object_or_404(Patient, pk=pk)
    context = {
        'page_title': f'Patient: {patient.full_name}',
        'patient': patient,
    }
    return render(request, 'patients/detail.html', context)


@login_required
def visit_list(request):
    """Visit list page with Tabulator.js table."""
    context = {
        'page_title': 'Visits',
        'api_endpoint': '/api/patients/visits/',
    }
    return render(request, 'visits/list.html', context)


@login_required
def visit_detail(request, pk):
    """Visit detail page."""
    from patients.models import Visit
    
    visit = get_object_or_404(Visit, pk=pk)
    context = {
        'page_title': f'Visit: {visit.visit_number}',
        'visit': visit,
    }
    return render(request, 'visits/detail.html', context)


@login_required
def queue_display(request):
    """Token queue display for waiting room screens."""
    department_id = request.GET.get('department')
    
    departments = Department.objects.filter(is_deleted=False)
    
    context = {
        'page_title': 'Token Queue',
        'departments': departments,
        'selected_department': department_id,
    }
    return render(request, 'queue/display.html', context)


@login_required
def queue_manage(request):
    """Token queue management for staff."""
    context = {
        'page_title': 'Manage Queue',
        'departments': Department.objects.filter(is_deleted=False),
    }
    return render(request, 'queue/manage.html', context)


@login_required
def scan_tracking(request):
    """Scan tracking dashboard for PET-CT, X-Ray, MRI, etc."""
    context = {
        'page_title': 'Scan Tracking',
    }
    return render(request, 'laboratory/scan_tracking.html', context)


@login_required
def scan_list(request):
    """List of scan orders with filters."""
    scan_type = request.GET.get('type', '')
    context = {
        'page_title': 'Scan Orders',
        'scan_type': scan_type,
        'api_endpoint': '/api/laboratory/radiology-orders/',
    }
    return render(request, 'laboratory/scan_list.html', context)


@login_required
def scan_order(request):
    """Create new scan order."""
    context = {
        'page_title': 'New Scan Order',
    }
    return render(request, 'laboratory/scan_order.html', context)


@login_required
def scan_detail(request, pk):
    """Scan detail page."""
    from laboratory.models import RadiologyOrder
    
    order = get_object_or_404(RadiologyOrder, pk=pk)
    context = {
        'page_title': f'Scan: {order.order_number}',
        'order': order,
    }
    return render(request, 'laboratory/scan_detail.html', context)


@login_required
def user_settings(request):
    context = {
        'page_title': 'User Settings',
    }
    return render(request, 'core/user_settings.html', context)


@login_required
def profile(request):
    """User profile page with profile picture upload."""
    if request.method == 'POST':
        # Handle profile picture upload
        if 'profile_picture' in request.FILES:
            user = request.user
            user.profile_picture = request.FILES['profile_picture']
            user.save()
            return redirect('profile')
    
    context = {
        'page_title': 'My Profile',
    }
    return render(request, 'core/profile.html', context)


@login_required
def lab_order_list(request):
    """Laboratory orders list page."""
    context = {
        'page_title': 'Laboratory Orders',
        'api_endpoint': '/api/laboratory/radiology-orders/',
    }
    return render(request, 'laboratory/order_list.html', context)


@login_required
def billing_list(request):
    """Billing and invoices list page."""
    context = {
        'page_title': 'Billing & Invoices',
    }
    return render(request, 'billing/list.html', context)


@login_required
def facility_list(request):
    """Facility Management page - Hospitals, Departments, Wards, Beds."""
    hospitals = Hospital.objects.filter(is_deleted=False)
    departments = Department.objects.filter(is_deleted=False)
    
    context = {
        'page_title': 'Facility Management',
        'hospitals': hospitals,
        'departments': departments,
    }
    return render(request, 'facility/list.html', context)


@login_required
def clinical_list(request):
    context = {
        'page_title': 'Clinical',
    }
    return render(request, 'clinical/list.html', context)
