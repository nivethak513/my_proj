"""Page URLs for visits app."""

from django.urls import path
from . import page_views

urlpatterns = [
    path('visits/', page_views.visit_list, name='visit_list'),
    path('visits/<uuid:pk>/', page_views.visit_detail, name='visit_detail'),
]
