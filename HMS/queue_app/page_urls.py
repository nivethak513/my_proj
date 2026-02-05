"""Page URLs for queue app."""

from django.urls import path
from . import page_views

urlpatterns = [
    path('queue/', page_views.queue_display, name='queue_display'),
    path('queue/manage/', page_views.queue_manage, name='queue_manage'),
]
