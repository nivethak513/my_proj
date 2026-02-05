"""
Core app API URLs.
"""

from django.urls import path
from . import api_views

urlpatterns = [
    path('preferences/', api_views.user_preferences, name='user-preferences'),
]
