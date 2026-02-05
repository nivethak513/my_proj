from django.urls import path

from . import api_views

urlpatterns = [
    path('user-settings/<str:key>/', api_views.user_setting, name='user_setting'),
]
