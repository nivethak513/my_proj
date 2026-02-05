"""API URLs for scans app."""

from rest_framework.routers import DefaultRouter
from . import api_views

router = DefaultRouter()
router.register(r'radiology-orders', api_views.RadiologyOrderViewSet, basename='radiology-order')

urlpatterns = router.urls
