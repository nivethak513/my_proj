"""
Dashboard views for real-time token display.
"""

from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_GET
from datetime import date

from queue_app.models import PatientToken
from core.models import Department


def token_display(request):
    """
    Token display for waiting room screens.
    Auto-refreshes to show current queue status.
    """
    department_id = request.GET.get('department')
    counter = request.GET.get('counter')
    counter = request.GET.get('counter')
    counter = request.GET.get('counter')
    
    departments = Department.objects.filter(
        is_deleted=False, 
        is_active=True
    )
    
    context = {
        'page_title': 'Token Display',
        'departments': departments,
        'selected_department': department_id,
        'refresh_interval': 5000,  # 5 seconds
    }
    
    return render(request, 'dashboard/token_display.html', context)


@require_GET
def token_data(request):
    """
    API endpoint for token display data.
    Returns current queue status as JSON.
    """
    department_id = request.GET.get('department')
    counter = request.GET.get('counter')
    today_date = date.today()
    
    queryset = PatientToken.objects.filter(
        is_deleted=False,
        token_date=today_date
    ).select_related('patient', 'department')
    
    if department_id:
        queryset = queryset.filter(department_id=department_id)
    
    # Current token being served
    current_qs = queryset.filter(status='in_progress')
    if counter:
        current_qs = current_qs.filter(counter_number=counter)
    current = current_qs.order_by('-called_at', '-issued_at').first()
    
    # Called tokens (on their way)
    called_tokens = queryset.filter(status='called')
    if counter:
        called_tokens = called_tokens.filter(counter_number=counter)
    called_tokens = called_tokens.order_by('-called_at')[:5]
    
    # Waiting queue (next up)
    waiting_tokens = queryset.filter(status='waiting').order_by('priority', 'issued_at')[:10]
    
    # Statistics
    # Calculate average wait time in Python for SQLite compatibility
    wait_times = queryset.filter(
        status__in=['in_progress', 'completed'],
        called_at__isnull=False,
        issued_at__isnull=False
    ).values_list('called_at', 'issued_at')
    
    total_wait_seconds = 0
    count_with_wait = 0
    for called_at, issued_at in wait_times:
        if called_at and issued_at:
            total_wait_seconds += (called_at - issued_at).total_seconds()
            count_with_wait += 1
            
    avg_wait_minutes = round((total_wait_seconds / count_with_wait) / 60, 1) if count_with_wait > 0 else '--'
    
    stats = {
        'total_today': queryset.count(),
        'waiting': queryset.filter(status='waiting').count(),
        'completed': queryset.filter(status='completed').count(),
        'avg_wait_time': avg_wait_minutes,
        'next_est_time': f"{int(avg_wait_minutes) + 2 if avg_wait_minutes != '--' else '--'} min",
    }
    
    # Add 'served' for queue display template
    stats['served'] = stats['completed']
    
    def token_to_dict(token):

        if not token:
            return None
        return {
            'token_number': token.token_number,
            'patient_name': token.patient.full_name,
            'counter': token.counter_number or '-',
            'room': token.room_number or '-',
            'priority': token.priority,
            'department': token.department.name if token.department else '',
        }
    
    data = {
        'current': token_to_dict(current),
        'called': [token_to_dict(t) for t in called_tokens],
        'waiting': [token_to_dict(t) for t in waiting_tokens],
        'statistics': stats,
        'stats': stats, # Duplicate for compatibility with older templates
    }
    
    return JsonResponse(data)



@login_required
def department_dashboard(request, department_id):
    """
    Department-specific dashboard with metrics.
    """
    department = Department.objects.get(id=department_id)
    
    # Get token statistics for today
    tokens_today = PatientToken.objects.filter(
        department=department,
        token_date=date.today(),
        is_deleted=False
    )
    
    stats = {
        'total': tokens_today.count(),
        'waiting': tokens_today.filter(status='waiting').count(),
        'in_progress': tokens_today.filter(status='in_progress').count(),
        'completed': tokens_today.filter(status='completed').count(),
        'no_show': tokens_today.filter(status='no_show').count(),
    }
    
    # Calculate average wait time
    from django.db.models import Avg, F
    from django.db.models.functions import Extract
    
    avg_wait = tokens_today.filter(
        status='completed',
        called_at__isnull=False
    ).annotate(
        wait_seconds=Extract(F('called_at') - F('issued_at'), 'epoch')
    ).aggregate(avg=Avg('wait_seconds'))
    
    avg_wait_minutes = round(avg_wait['avg'] / 60, 1) if avg_wait['avg'] else 0
    
    context = {
        'page_title': f'{department.name} Dashboard',
        'department': department,
        'stats': stats,
        'avg_wait_time': avg_wait_minutes,
    }
    
    return render(request, 'dashboard/department.html', context)
