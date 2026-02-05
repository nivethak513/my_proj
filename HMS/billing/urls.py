"""
Billing app API URLs.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .api_views import (
    InvoiceViewSet, ChargeViewSet, PaymentViewSet,
    InsuranceProviderViewSet, InsurancePlanViewSet
)

router = DefaultRouter()
router.register(r'invoices', InvoiceViewSet, basename='invoice')
router.register(r'charges', ChargeViewSet, basename='charge')
router.register(r'payments', PaymentViewSet, basename='payment')
router.register(r'insurance-providers', InsuranceProviderViewSet, basename='insurance-provider')
router.register(r'insurance-plans', InsurancePlanViewSet, basename='insurance-plan')

urlpatterns = [
    path('', include(router.urls)),
]
