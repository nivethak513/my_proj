"""
Core API URLs.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views, api_views

router = DefaultRouter()
router.register(r'hospitals', views.HospitalViewSet, basename='hospital')
router.register(r'departments', views.DepartmentViewSet, basename='department')
router.register(r'wards', views.WardViewSet, basename='ward')
router.register(r'beds', views.BedViewSet, basename='bed')
router.register(r'services', views.ServiceViewSet, basename='service')
router.register(r'users', views.UserViewSet, basename='user')

urlpatterns = [
    path('', include(router.urls)),
    path('user/preferences/', api_views.user_preferences, name='user-preferences'),
    path('settings/global/', api_views.application_settings, name='global-settings'),
    path('stats/dashboard/', api_views.dashboard_stats, name='dashboard-stats'),
    path('lookup/', api_views.lookup_data, name='lookup-data'),
]


