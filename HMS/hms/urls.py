"""
HMS - Enterprise Hospital Management System
URL Configuration
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from core.health_views import health_check, readiness_check, liveness_check

urlpatterns = [
    # Health Check Endpoints (for container orchestration)
    path('health/', health_check, name='health_check'),
    path('health/ready/', readiness_check, name='readiness_check'),
    path('health/live/', liveness_check, name='liveness_check'),
    
    # Admin
    path('admin/', admin.site.urls),
    
    # API URLs
    path('api/', include('core.urls')),
    path('api/patients/', include('patients.urls')),
    path('api/clinical/', include('clinical.urls')),
    path('api/laboratory/', include('laboratory.urls')),
    path('api/billing/', include('billing.urls')),
    path('api/ptinters/', include('ptinters.urls')),
    path('api/labels/', include('labels.urls')),
    path('api/settings/', include('settings.urls')),
    path('api/visits/', include('visits.urls')),
    path('api/appointments/', include('appointments.urls')),
    path('api/queue/', include('queue_app.urls')),
    path('api/scans/', include('scans.urls')),
    
    # Dashboard API
    path('dashboard/', include('dashboard.urls')),
    
    # Page URLs (HTML views)
    path('', include('core.page_urls')),
]

# Serve media and static files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATICFILES_DIRS[0])
