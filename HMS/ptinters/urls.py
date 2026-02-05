from django.urls import path, include
from rest_framework.routers import DefaultRouter

from . import api_views

router = DefaultRouter()
router.register(r'printers', api_views.PrinterViewSet, basename='printer')
router.register(r'jobs', api_views.PrintJobViewSet, basename='print-job')
router.register(r'logs', api_views.PrintLogViewSet, basename='print-log')

urlpatterns = [
    path('', include(router.urls)),
    path('print/patient/', api_views.print_patient_label, name='print-patient-label'),
]
