"""API views for queue app."""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from core.pagination import TabulatorPagination
from .models import PatientToken
from .serializers import PatientTokenSerializer


class PatientTokenViewSet(viewsets.ModelViewSet):
    """
    API endpoint for patient queue tokens.
    Used by real-time dashboard.
    """

    permission_classes = [IsAuthenticated]
    serializer_class = PatientTokenSerializer
    pagination_class = TabulatorPagination

    tabulator_sort_fields = [
        'token_number', 'issued_at', 'status', 'priority'
    ]
    tabulator_filter_fields = [
        'token_number', 'status', 'priority', 'department', 'token_date'
    ]
    search_fields = [
        'token_number', 'patient__mrn', 'patient__first_name', 'patient__last_name'
    ]

    def get_queryset(self):
        """Get tokens filtered by department and date."""
        from datetime import date

        queryset = PatientToken.objects.filter(
            is_deleted=False,
            token_date=date.today()
        ).select_related(
            'patient', 'hospital', 'department', 'assigned_to'
        )

        department_id = self.request.query_params.get('department')
        if department_id:
            queryset = queryset.filter(department_id=department_id)
        elif hasattr(self.request, 'department_filter') and self.request.department_filter:
            queryset = queryset.filter(department_id=self.request.department_filter)

        return queryset.order_by('priority', 'issued_at')

    def _get_scoped_queryset(self, department_id=None):
        from datetime import date
        queryset = PatientToken.objects.filter(
            is_deleted=False,
            token_date=date.today()
        )
        if department_id:
            queryset = queryset.filter(department_id=department_id)
        return queryset

    @action(detail=True, methods=['post'])
    def call(self, request, pk=None):
        """Call a token (display on dashboard)."""
        token = self.get_object()
        counter = request.data.get('counter')
        room = request.data.get('room')

        token.call_token(request.user, counter, room)

        serializer = self.get_serializer(token)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def start(self, request, pk=None):
        """Mark service as started."""
        token = self.get_object()
        token.start_service()

        serializer = self.get_serializer(token)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Mark service as completed."""
        token = self.get_object()
        token.complete_service()

        serializer = self.get_serializer(token)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        """Get dashboard data for real-time display."""
        from datetime import date

        department_id = request.query_params.get('department')

        queryset = PatientToken.objects.filter(
            is_deleted=False,
            token_date=date.today()
        )

        if department_id:
            queryset = queryset.filter(department_id=department_id)

        current = queryset.filter(status='in_progress').first()
        called = queryset.filter(status='called').order_by('called_at')[:3]
        waiting = queryset.filter(status='waiting').order_by('priority', 'issued_at')[:10]

        stats = {
            'total_issued': queryset.count(),
            'waiting': queryset.filter(status='waiting').count(),
            'in_progress': queryset.filter(status='in_progress').count(),
            'completed': queryset.filter(status='completed').count(),
            'no_show': queryset.filter(status='no_show').count(),
        }

        return Response({
            'current': PatientTokenSerializer(current).data if current else None,
            'called': PatientTokenSerializer(called, many=True).data,
            'waiting': PatientTokenSerializer(waiting, many=True).data,
            'statistics': stats
        })

    @action(detail=False, methods=['post'])
    def advance(self, request):
        """Advance queue to the next token for a counter."""
        from django.utils import timezone

        counter = request.data.get('counter')
        department_id = request.data.get('department')

        if not counter:
            return Response(
                {'error': 'counter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        queryset = self._get_scoped_queryset(department_id)

        current = queryset.filter(
            status='in_progress',
            counter_number=counter
        ).order_by('issued_at').first()

        if current:
            current.status = 'completed'
            current.completed_at = timezone.now()
            current.save(update_fields=['status', 'completed_at', 'updated_at'])

        next_token = queryset.filter(status='waiting').order_by(
            'priority', 'issued_at'
        ).first()

        if not next_token:
            return Response({'message': 'no_waiting'})

        next_token.call_token(request.user, counter=counter)
        next_token.start_service()

        serializer = PatientTokenSerializer(next_token)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def previous(self, request):
        """Move back to the previous called token for a counter."""
        counter = request.data.get('counter')
        department_id = request.data.get('department')

        if not counter:
            return Response(
                {'error': 'counter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        queryset = self._get_scoped_queryset(department_id)

        current = queryset.filter(
            status='in_progress',
            counter_number=counter
        ).order_by('-issued_at').first()

        previous_qs = queryset.filter(
            status='called',
            counter_number=counter
        )
        if current:
            previous_qs = previous_qs.exclude(id=current.id)

        previous = previous_qs.order_by('-called_at', '-issued_at').first()

        if not previous:
            return Response({'message': 'no_previous'})

        if current:
            current.status = 'called'
            current.started_at = None
            current.save(update_fields=['status', 'started_at', 'updated_at'])

        previous.start_service()

        serializer = PatientTokenSerializer(previous)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def reset(self, request):
        """Reset queue state for a counter back to waiting."""
        counter = request.data.get('counter')
        department_id = request.data.get('department')

        if not counter:
            return Response(
                {'error': 'counter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        queryset = self._get_scoped_queryset(department_id)

        queryset.filter(
            counter_number=counter,
            status__in=['in_progress', 'called']
        ).update(
            status='waiting',
            called_at=None,
            started_at=None,
            completed_at=None,
        )

        next_token = queryset.filter(status='waiting').order_by(
            'priority', 'issued_at'
        ).first()

        if not next_token:
            return Response({'message': 'no_waiting'})

        next_token.call_token(request.user, counter=counter)
        next_token.start_service()

        serializer = PatientTokenSerializer(next_token)
        return Response(serializer.data)
