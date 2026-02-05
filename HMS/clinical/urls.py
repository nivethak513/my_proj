"""
Clinical app API URLs.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from . import api_views

# Placeholder - will be populated with clinical viewsets
router = DefaultRouter()

router.register(r'diagnoses', api_views.PatientDiagnosisViewSet, basename='patient-diagnosis')
router.register(r'procedures', api_views.PatientProcedureViewSet, basename='patient-procedure')
router.register(r'notes', api_views.ClinicalNoteViewSet, basename='clinical-note')
router.register(r'vitals', api_views.VitalSignViewSet, basename='vital-sign')
router.register(r'medications', api_views.MedicationViewSet, basename='medication')
router.register(r'medication-orders', api_views.MedicationOrderViewSet, basename='medication-order')

urlpatterns = [
    path('', include(router.urls)),
]
