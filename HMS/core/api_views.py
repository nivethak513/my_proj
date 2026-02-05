"""
API views for core app.
"""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import UserPreference


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def user_preferences(request):
    """
    GET: Retrieve current user's preferences
    PATCH: Update current user's preferences
    
    Used for cross-device persistence of user settings like table page size.
    """
    prefs = UserPreference.get_or_create_for_user(request.user)
    
    if request.method == 'GET':
        return Response({
            'table_page_size': prefs.table_page_size,
            'ui_settings': prefs.ui_settings,
        })
    
    elif request.method == 'PATCH':
        data = request.data
        
        # Update table_page_size if provided
        if 'table_page_size' in data:
            page_size = int(data['table_page_size'])
            # Validate page size is in allowed range
            if page_size in [5, 10, 25, 50, 100]:
                prefs.table_page_size = page_size
        
        # Update ui_settings if provided
        if 'ui_settings' in data and isinstance(data['ui_settings'], dict):
            # Merge with existing settings
            prefs.ui_settings.update(data['ui_settings'])
        
        prefs.save()
        
        return Response({
            'table_page_size': prefs.table_page_size,
            'ui_settings': prefs.ui_settings,
        })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def application_settings(request):
    """
    Retrieve global application settings.
    """
    from .models import ApplicationSettings
    settings_dict = ApplicationSettings.get_settings_dict()
    return Response(settings_dict)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """
    Get summary statistics for the dashboard.
    """
    from patients.models import Patient
    from visits.models import Visit
    from queue_app.models import PatientToken
    from scans.models import RadiologyOrder
    from django.utils import timezone
    
    today = timezone.now().date()
    user = request.user
    hospital = getattr(user, 'hospital', None)
    
    # Base querysets
    patient_qs = Patient.objects.filter(is_deleted=False)
    visit_qs = Visit.objects.filter(is_deleted=False)
    order_qs = RadiologyOrder.objects.filter(is_deleted=False)
    token_qs = PatientToken.objects.filter(is_deleted=False)
    
    # Filter by hospital if applicable
    if hospital:
        patient_qs = patient_qs.filter(hospital=hospital)
        visit_qs = visit_qs.filter(hospital=hospital)
        order_qs = order_qs.filter(hospital=hospital)
        token_qs = token_qs.filter(hospital=hospital)
    
    stats = {
        'patients': patient_qs.count(),
        'visits': visit_qs.filter(created_at__date=today).count(),
        'queue': token_qs.filter(status='waiting').count(),
        'scans': order_qs.filter(status__in=['ordered', 'scheduled', 'in_progress']).count(),
    }
    
    return Response(stats)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def lookup_data(request):
    """
    Retrieve all lookup/reference data for dropdowns and filters.
    This centralizes all choice data so frontend is fully database-driven.
    
    Query params:
    - categories: comma-separated list of categories to include (optional)
      e.g., ?categories=modalities,departments,visit_statuses
    
    Categories available:
    - departments: all active departments
    - hospitals: all active hospitals
    - modalities: imaging modalities from database
    - visit_statuses: visit status choices
    - visit_types: visit type choices
    - patient_statuses: patient status choices
    - genders: gender choices
    - blood_types: blood type options
    - radiology_statuses: radiology order status choices
    - priorities: priority level choices
    - user_roles: user role choices
    - payment_types: payment type choices
    - lateralities: laterality choices
    - queue_statuses: queue/token status choices
    - lab_statuses: laboratory order status choices
    - report_statuses: report status choices
    - status_colors: status color configurations for UI
    """
    from .models import Hospital, Department, User, UserRole
    from scans.models import ImagingModality, RadiologyOrderStatus
    from visits.models import VisitStatus, Visit
    from patients.models import Patient
    from queue_app.models import PatientToken
    from laboratory.models import LabOrder, Sample
    
    user = request.user
    hospital = getattr(user, 'hospital', None)
    
    # Get requested categories
    categories_param = request.query_params.get('categories', '')
    requested_categories = [c.strip() for c in categories_param.split(',') if c.strip()] if categories_param else None
    
    def should_include(category):
        return requested_categories is None or category in requested_categories
    
    data = {}
    
    # Departments from database
    if should_include('departments'):
        dept_qs = Department.objects.filter(is_active=True).select_related('hospital')
        if hospital:
            dept_qs = dept_qs.filter(hospital=hospital)
        data['departments'] = [
            {'value': str(d.id), 'label': d.name, 'code': d.code, 'type': d.department_type}
            for d in dept_qs.order_by('name')
        ]
    
    # Hospitals from database
    if should_include('hospitals'):
        data['hospitals'] = [
            {'value': str(h.id), 'label': h.name, 'code': h.code}
            for h in Hospital.objects.filter(is_active=True).order_by('name')
        ]
    
    # Imaging Modalities from database
    if should_include('modalities'):
        modality_qs = ImagingModality.objects.filter(is_active=True)
        data['modalities'] = [
            {
                'value': str(m.id), 
                'label': m.name, 
                'code': m.code,
                'type': m.modality_type,
                'description': m.description
            }
            for m in modality_qs.order_by('name')
        ]
        # Also provide modality types from model choices
        data['modality_types'] = [
            {'value': v, 'label': l}
            for v, l in ImagingModality._meta.get_field('modality_type').choices
        ]
    
    # Visit statuses from model choices
    if should_include('visit_statuses'):
        data['visit_statuses'] = [
            {'value': s.value, 'label': s.label}
            for s in VisitStatus
        ]
    
    # Visit types from model choices
    if should_include('visit_types'):
        data['visit_types'] = [
            {'value': v, 'label': l}
            for v, l in Visit._meta.get_field('visit_type').choices
        ]
    
    # Patient statuses from model choices
    if should_include('patient_statuses'):
        data['patient_statuses'] = [
            {'value': v, 'label': l}
            for v, l in Patient._meta.get_field('status').choices
        ]
    
    # Genders from model choices
    if should_include('genders'):
        data['genders'] = [
            {'value': v, 'label': l}
            for v, l in Patient._meta.get_field('gender').choices
        ]
    
    # Relationship types for emergency contacts
    if should_include('relationships'):
        data['relationships'] = [
            {'value': 'spouse', 'label': 'Spouse'},
            {'value': 'parent', 'label': 'Parent'},
            {'value': 'child', 'label': 'Child'},
            {'value': 'sibling', 'label': 'Sibling'},
            {'value': 'grandparent', 'label': 'Grandparent'},
            {'value': 'relative', 'label': 'Other Relative'},
            {'value': 'friend', 'label': 'Friend'},
            {'value': 'other', 'label': 'Other'},
        ]
    
    # Blood types - common medical options
    if should_include('blood_types'):
        data['blood_types'] = [
            {'value': '', 'label': 'Unknown'},
            {'value': 'A+', 'label': 'A+'},
            {'value': 'A-', 'label': 'A-'},
            {'value': 'B+', 'label': 'B+'},
            {'value': 'B-', 'label': 'B-'},
            {'value': 'AB+', 'label': 'AB+'},
            {'value': 'AB-', 'label': 'AB-'},
            {'value': 'O+', 'label': 'O+'},
            {'value': 'O-', 'label': 'O-'},
        ]
    
    # Radiology order statuses from model choices
    if should_include('radiology_statuses'):
        data['radiology_statuses'] = [
            {'value': s.value, 'label': s.label}
            for s in RadiologyOrderStatus
        ]

    # Radiology procedures from database
    if should_include('radiology_procedures'):
        from scans.models import RadiologyProcedure
        procedure_qs = RadiologyProcedure.objects.filter(is_active=True)
        data['radiology_procedures'] = [
            {
                'value': str(p.id),
                'label': p.name,
                'code': p.code,
                'modality_type': p.modality_type
            }
            for p in procedure_qs.order_by('name')
        ]
    
    # Priority choices
    if should_include('priorities'):
        from scans.models import RadiologyOrder
        data['priorities'] = [
            {'value': v, 'label': l}
            for v, l in RadiologyOrder._meta.get_field('priority').choices
        ]
    
    # Laterality choices
    if should_include('lateralities'):
        from scans.models import RadiologyOrder
        data['lateralities'] = [
            {'value': v, 'label': l}
            for v, l in RadiologyOrder._meta.get_field('laterality').choices
        ]
    
    # User roles from model choices
    if should_include('user_roles'):
        data['user_roles'] = [
            {'value': r.value, 'label': r.label}
            for r in UserRole
        ]
    
    # Payment types from Visit model
    if should_include('payment_types'):
        data['payment_types'] = [
            {'value': v, 'label': l}
            for v, l in Visit._meta.get_field('payment_type').choices
        ]
    
    # Queue/Token statuses
    if should_include('queue_statuses'):
        data['queue_statuses'] = [
            {'value': v, 'label': l}
            for v, l in PatientToken._meta.get_field('status').choices
        ]
    
    # Lab order statuses
    if should_include('lab_statuses'):
        data['lab_statuses'] = [
            {'value': v, 'label': l}
            for v, l in LabOrder._meta.get_field('status').choices
        ]
    
    # Sample statuses
    if should_include('sample_statuses'):
        data['sample_statuses'] = [
            {'value': v, 'label': l}
            for v, l in Sample._meta.get_field('status').choices
        ]
    
    # Report statuses
    if should_include('report_statuses'):
        from scans.models import RadiologyReport
        data['report_statuses'] = [
            {'value': v, 'label': l}
            for v, l in RadiologyReport._meta.get_field('status').choices
        ]
    
    # Status color configurations for consistent UI rendering
    if should_include('status_colors'):
        data['status_colors'] = {
            # Common status colors
            'open': {'bg': '#dbeafe', 'color': '#1e40af', 'label': 'Open'},
            'in_progress': {'bg': '#fef3c7', 'color': '#92400e', 'label': 'In Progress'},
            'completed': {'bg': '#d1fae5', 'color': '#065f46', 'label': 'Completed'},
            'closed': {'bg': '#e5e7eb', 'color': '#374151', 'label': 'Closed'},
            'cancelled': {'bg': '#fee2e2', 'color': '#991b1b', 'label': 'Cancelled'},
            'active': {'bg': '#d1fae5', 'color': '#065f46', 'label': 'Active'},
            'inactive': {'bg': '#e5e7eb', 'color': '#374151', 'label': 'Inactive'},
            'waiting': {'bg': '#fef3c7', 'color': '#92400e', 'label': 'Waiting'},
            'called': {'bg': '#dbeafe', 'color': '#1e40af', 'label': 'Called'},
            'ordered': {'bg': '#dbeafe', 'color': '#1e40af', 'label': 'Ordered'},
            'scheduled': {'bg': '#e0e7ff', 'color': '#3730a3', 'label': 'Scheduled'},
            'reported': {'bg': '#d1fae5', 'color': '#065f46', 'label': 'Reported'},
            'verified': {'bg': '#d1fae5', 'color': '#065f46', 'label': 'Verified'},
            'final': {'bg': '#d1fae5', 'color': '#065f46', 'label': 'Final'},
            'draft': {'bg': '#e5e7eb', 'color': '#374151', 'label': 'Draft'},
            'preliminary': {'bg': '#fef3c7', 'color': '#92400e', 'label': 'Preliminary'},
            'amended': {'bg': '#fce7f3', 'color': '#9d174d', 'label': 'Amended'},
            'sample_collected': {'bg': '#e0f2fe', 'color': '#0369a1', 'label': 'Sample Collected'},
            'processing': {'bg': '#fef3c7', 'color': '#92400e', 'label': 'Processing'},
        }
        # Priority colors
        data['priority_colors'] = {
            'routine': {'bg': '#d1fae5', 'color': '#065f46', 'label': 'Routine'},
            'normal': {'bg': '#d1fae5', 'color': '#065f46', 'label': 'Normal'},
            'urgent': {'bg': '#fef3c7', 'color': '#92400e', 'label': 'Urgent'},
            'stat': {'bg': '#fee2e2', 'color': '#991b1b', 'label': 'STAT'},
            'critical': {'bg': '#fee2e2', 'color': '#991b1b', 'label': 'Critical'},
            'vip': {'bg': '#fce7f3', 'color': '#9d174d', 'label': 'VIP'},
        }
    
    # Active users (doctors, nurses, etc.) for assignment dropdowns
    if should_include('doctors'):
        doctor_qs = User.objects.filter(role=UserRole.DOCTOR, is_active=True)
        if hospital:
            doctor_qs = doctor_qs.filter(hospital=hospital)
        data['doctors'] = [
            {'value': str(u.id), 'label': u.get_full_name(), 'email': u.email}
            for u in doctor_qs.order_by('first_name', 'last_name')
        ]
    
    if should_include('nurses'):
        nurse_qs = User.objects.filter(role=UserRole.NURSE, is_active=True)
        if hospital:
            nurse_qs = nurse_qs.filter(hospital=hospital)
        data['nurses'] = [
            {'value': str(u.id), 'label': u.get_full_name(), 'email': u.email}
            for u in nurse_qs.order_by('first_name', 'last_name')
        ]
    
    if should_include('staff'):
        staff_qs = User.objects.filter(is_active=True)
        if hospital:
            staff_qs = staff_qs.filter(hospital=hospital)
        data['staff'] = [
            {'value': str(u.id), 'label': u.get_full_name(), 'role': u.role}
            for u in staff_qs.order_by('first_name', 'last_name')
        ]
    
    return Response(data)

