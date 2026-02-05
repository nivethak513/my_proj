"""Page views for visits app."""

from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required

from .models import Visit


@login_required
def visit_list(request):
    """Visit list page with Tabulator.js table."""
    context = {
        'page_title': 'Visits',
        'api_endpoint': '/api/visits/',
    }
    return render(request, 'visits/list.html', context)


@login_required
def visit_detail(request, pk):
    """Visit detail page."""
    visit = get_object_or_404(Visit, pk=pk)
    context = {
        'page_title': f'Visit: {visit.visit_number}',
        'visit': visit,
    }
    return render(request, 'visits/detail.html', context)
