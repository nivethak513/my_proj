"""API URLs for visits app."""

from rest_framework.routers import DefaultRouter
from . import api_views

router = DefaultRouter()
router.register(r'', api_views.VisitViewSet, basename='visit')
router.register(r'transfers', api_views.TransferViewSet, basename='transfer')

urlpatterns = router.urls
