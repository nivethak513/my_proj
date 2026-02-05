"""
Patients app API URLs.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import api_views

router = DefaultRouter()
router.register(r'', api_views.PatientViewSet, basename='patient')

urlpatterns = [
    path('', include(router.urls)),
]
