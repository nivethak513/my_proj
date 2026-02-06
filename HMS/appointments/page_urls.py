"""Page URLs for appointments app."""

from django.urls import path
from . import page_views

urlpatterns = [
    path('appointments/', page_views.appointment_calendar, name='appointment_calendar'),
]
