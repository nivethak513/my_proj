"""Page URLs for scans app."""

from django.urls import path
from . import page_views

urlpatterns = [
    path('scans/', page_views.scan_tracking, name='scan_tracking'),
    path('scans/list/', page_views.scan_list, name='scan_list'),
    path('scans/order/', page_views.scan_order, name='scan_order'),
    path('scans/<uuid:pk>/', page_views.scan_detail, name='scan_detail'),
]
