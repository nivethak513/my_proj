"""Page views for scans app."""

from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required

from .models import RadiologyOrder


@login_required
def scan_tracking(request):
    """Scan tracking dashboard for PET-CT, X-Ray, MRI, etc."""
    context = {
        'page_title': 'Scan Tracking',
    }
    return render(request, 'scans/scan_tracking.html', context)


@login_required
def scan_list(request):
    """List of scan orders with filters."""
    scan_type = request.GET.get('type', '')
    context = {
        'page_title': 'Scan Orders',
        'scan_type': scan_type,
        'api_endpoint': '/api/scans/radiology-orders/',
    }
    return render(request, 'scans/scan_list.html', context)


@login_required
def scan_order(request):
    """Create new scan order."""
    context = {
        'page_title': 'New Scan Order',
    }
    return render(request, 'scans/scan_order.html', context)


@login_required
def scan_detail(request, pk):
    """Scan detail page."""
    order = get_object_or_404(RadiologyOrder, pk=pk)
    context = {
        'page_title': f'Scan: {order.order_number}',
        'order': order,
    }
    return render(request, 'scans/scan_detail.html', context)
