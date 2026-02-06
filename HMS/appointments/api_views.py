"""API views for appointments app."""

from datetime import datetime, timedelta
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Q

from core.pagination import TabulatorPagination
from .models import Appointment, AppointmentScheduleSettings
from .serializers import (
    AppointmentListSerializer,
    AppointmentDetailSerializer,
    AppointmentCreateSerializer,
    AppointmentUpdateSerializer,
    AppointmentScheduleSettingsSerializer,
)


class AppointmentViewSet(viewsets.ModelViewSet):
    """API endpoint for appointments."""

    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination

    tabulator_sort_fields = [
        'start_time', 'end_time', 'status', 'created_at',
        'patient__first_name', 'patient__last_name',
    ]
    tabulator_filter_fields = [
        'patient', 'department', 'hospital', 'status',
        'assigned_to', 'start_time', 'end_time',
    ]
    search_fields = [
        'reason', 'notes',
        'patient__first_name', 'patient__last_name', 'patient__mrn',
    ]

    def get_queryset(self):
        qs = Appointment.objects.filter(is_deleted=False).select_related(
            'patient', 'hospital', 'department', 'assigned_to'
        )
        if hasattr(self.request, 'accessible_departments'):
            qs = qs.filter(department_id__in=self.request.accessible_departments)
        return qs.order_by('start_time')

    def get_serializer_class(self):
        if self.action == 'list':
            return AppointmentListSerializer
        if self.action == 'create':
            return AppointmentCreateSerializer
        if self.action in ('update', 'partial_update'):
            return AppointmentUpdateSerializer
        return AppointmentDetailSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user, updated_by=self.request.user)

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)

    @action(detail=False, methods=['get'], url_path='calendar')
    def calendar(self, request):
        """
        Return appointments in a date range for calendar view.
        Query params: start (ISO datetime), end (ISO datetime), department (optional), patient (optional).
        """
        start_param = request.query_params.get('start')
        end_param = request.query_params.get('end')
        department_id = request.query_params.get('department')
        patient_id = request.query_params.get('patient')

        if not start_param or not end_param:
            return Response(
                {'error': 'Query params start and end (ISO datetime) are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            start = timezone.make_aware(datetime.fromisoformat(start_param.replace('Z', '+00:00')))
            end = timezone.make_aware(datetime.fromisoformat(end_param.replace('Z', '+00:00')))
        except (ValueError, TypeError):
            return Response(
                {'error': 'Invalid start or end datetime format.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        qs = self.get_queryset().filter(
            start_time__lt=end,
            end_time__gt=start,
        )
        if department_id:
            qs = qs.filter(department_id=department_id)
        if patient_id:
            qs = qs.filter(patient_id=patient_id)

        serializer = AppointmentListSerializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='schedule-settings')
    def schedule_settings(self, request):
        """
        Return database-driven calendar config (slot duration, day start/end).
        Query param: hospital (optional UUID). Uses hospital-specific settings if found,
        otherwise global (hospital=null). Falls back to defaults if no row exists.
        """
        hospital_id = request.query_params.get('hospital')
        qs = AppointmentScheduleSettings.objects.filter(is_active=True)
        if hospital_id:
            settings_obj = qs.filter(hospital_id=hospital_id).first()
        else:
            settings_obj = qs.filter(hospital__isnull=True).first()
        if not settings_obj:
            settings_obj = qs.first()
        if not settings_obj:
            data = {
                'slot_duration_minutes': 30,
                'day_start_hour': 8,
                'day_end_hour': 18,
            }
        else:
            data = AppointmentScheduleSettingsSerializer(settings_obj).data
        return Response(data)
