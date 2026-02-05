"""Page views for queue app."""

from django.shortcuts import render
from django.contrib.auth.decorators import login_required

from core.models import Department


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
        'api_endpoint': '/api/queue/',
    }
    return render(request, 'queue/manage.html', context)
