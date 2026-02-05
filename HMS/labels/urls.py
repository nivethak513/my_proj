from django.urls import path, include
from rest_framework.routers import DefaultRouter

from . import api_views

router = DefaultRouter()
router.register(r'labels', api_views.LabelTemplateViewSet, basename='label-template')

urlpatterns = [
    path('', include(router.urls)),
]
