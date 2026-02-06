"""
Core page URLs (HTML views).
"""

from django.urls import path, include
from django.contrib.auth import views as auth_views
from . import page_views
from ptinters import page_views as ptinters_views
from labels import page_views as labels_views

urlpatterns = [
    # Authentication
    path('login/', auth_views.LoginView.as_view(template_name='auth/login.html'), name='login'),
    path('logout/', auth_views.LogoutView.as_view(next_page='login'), name='logout'),
    
    # Home/Dashboard
    path('', page_views.home, name='home'),
    
    # Patient pages
    path('patients/', page_views.patient_list, name='patient_list'),
    path('patients/register/', page_views.patient_register, name='patient_register'),
    path('patients/<uuid:pk>/', page_views.patient_detail, name='patient_detail'),
    
    # Visit pages
    path('', include('visits.page_urls')),
    # Appointment pages
    path('', include('appointments.page_urls')),
    
    # Token Queue pages
    path('', include('queue_app.page_urls')),
    
    # Scan/Imaging pages
    path('', include('scans.page_urls')),
    
    # User Profile
    path('profile/', page_views.profile, name='profile'),
    path('settings/user/', page_views.user_settings, name='user_settings'),
    
    # Laboratory pages
    path('laboratory/', page_views.lab_order_list, name='lab_order_list'),
    
    # Billing pages
    path('billing/', page_views.billing_list, name='billing_list'),

    # Facility Management pages
    path('facility/', page_views.facility_list, name='facility_list'),

    # Clinical pages
    path('clinical/', page_views.clinical_list, name='clinical_list'),

    # Printing pages
    path('ptinters/', ptinters_views.printers_page, name='printers_page'),
    path('labels/', labels_views.labels_page, name='labels_page'),
]
