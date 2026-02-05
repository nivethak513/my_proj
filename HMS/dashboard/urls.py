"""
Dashboard app URLs for real-time token display.
"""

from django.urls import path
from . import views

urlpatterns = [
    # Token display dashboard (for screens in waiting rooms)
    path('tokens/', views.token_display, name='token_display'),
    path('tokens/data/', views.token_data, name='token_data'),
    
    # Department-specific dashboards
    path('department/<uuid:department_id>/', views.department_dashboard, name='department_dashboard'),
]
