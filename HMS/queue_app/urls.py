"""API URLs for queue app."""

from rest_framework.routers import DefaultRouter
from . import api_views

router = DefaultRouter()
router.register(r'', api_views.PatientTokenViewSet, basename='token')

urlpatterns = router.urls
