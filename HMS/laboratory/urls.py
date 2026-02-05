"""
Laboratory app API URLs.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .api_views import SampleViewSet, LabOrderViewSet

router = DefaultRouter()
router.register(r'samples', SampleViewSet, basename='sample')
router.register(r'orders', LabOrderViewSet, basename='lab-order')

urlpatterns = [
    path('', include(router.urls)),
]
