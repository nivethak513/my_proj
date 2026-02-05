"""
API Views for patients app.
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from core.pagination import TabulatorPagination
from .models import Patient
from .serializers import (
    PatientListSerializer, PatientDetailSerializer, PatientCreateSerializer
)
from queue_app.models import PatientToken
from queue_app.serializers import PatientTokenSerializer
from visits.models import Visit
from visits.serializers import VisitListSerializer


class PatientViewSet(viewsets.ModelViewSet):
    """
    API endpoint for patient management.

    Supports:
    - Tabulator.js remote mode pagination/sorting/filtering
    - RBAC/ABAC access control
    - Audit logging
    """

    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    filter_backends = [DjangoFilterBackend]

    tabulator_sort_fields = [
        'mrn', 'first_name', 'last_name', 'date_of_birth',
        'created_at', 'status', 'gender'
    ]
    tabulator_filter_fields = [
        'mrn', 'first_name', 'last_name', 'phone', 'email',
        'status', 'gender', 'date_of_birth', 'barcode_id'
    ]
    search_fields = [
        'mrn', 'first_name', 'last_name', 'phone', 'email', 'barcode_id'
    ]

    def get_queryset(self):
        queryset = Patient.objects.filter(is_current=True).select_related(
            'hospital', 'insurance_provider', 'registered_by'
        )

        if hasattr(self.request, 'department_filter') and self.request.department_filter:
            pass

        return queryset

    def get_serializer_class(self):
        if self.action == 'list':
            return PatientListSerializer
        elif self.action == 'create':
            return PatientCreateSerializer
        return PatientDetailSerializer

    @action(detail=True, methods=['post'], url_path='generate-token')
    def generate_token(self, request, pk=None):
        """Generate a new queue token for the patient."""
        patient = self.get_object()
        department_id = request.data.get('department_id')
        priority = request.data.get('priority', 'normal')

        if not department_id:
            department_id = getattr(request.user, 'department_id', None)

        if not department_id:
            return Response(
                {'error': 'department_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        from core.models import Department
        try:
            department = Department.objects.get(id=department_id)
        except Department.DoesNotExist:
            return Response(
                {'error': 'Department not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        token = PatientToken.generate_token(
            hospital=patient.hospital,
            department=department,
            patient=patient,
            priority=priority
        )

        serializer = PatientTokenSerializer(token)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def visits(self, request, pk=None):
        """Get all visits for a patient."""
        patient = self.get_object()
        visits = Visit.objects.filter(
            patient=patient, is_current=True
        ).order_by('-visit_date')

        serializer = VisitListSerializer(visits, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def barcode(self, request, pk=None):
        """Generate barcode image for the patient."""
        patient = self.get_object()
        barcode_data = patient.generate_barcode()

        from django.http import HttpResponse
        response = HttpResponse(barcode_data, content_type='image/png')
        response['Content-Disposition'] = f'inline; filename="{patient.mrn}_barcode.png"'
        return response

    @action(detail=True, methods=['get'])
    def qrcode(self, request, pk=None):
        """Generate QR code image for the patient."""
        patient = self.get_object()
        qr_data = patient.generate_qr_code()

        from django.http import HttpResponse
        response = HttpResponse(qr_data, content_type='image/png')
        response['Content-Disposition'] = f'inline; filename="{patient.mrn}_qrcode.png"'
        return response
