"""API URLs for appointments app."""

from rest_framework.routers import DefaultRouter
from . import api_views

router = DefaultRouter()
router.register(r'', api_views.AppointmentViewSet, basename='appointment')

urlpatterns = router.urls
