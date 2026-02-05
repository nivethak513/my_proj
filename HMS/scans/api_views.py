"""API views for scans app."""

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from core.pagination import TabulatorPagination
from .models import RadiologyOrder, ImagingModality
from .serializers import RadiologyOrderListSerializer


class RadiologyOrderViewSet(viewsets.ModelViewSet):
    """API endpoint for radiology orders."""

    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = RadiologyOrderListSerializer

    tabulator_sort_fields = [
        'order_number', 'scheduled_date', 'created_at', 'status', 'priority'
    ]
    tabulator_filter_fields = [
        'order_number', 'accession_number', 'status', 'priority', 'modality'
    ]
    search_fields = [
        'order_number', 'accession_number', 'patient__mrn',
        'patient__first_name', 'patient__last_name'
    ]

    def get_queryset(self):
        user = self.request.user

        queryset = RadiologyOrder.objects.select_related(
            'patient', 'visit', 'modality', 'hospital',
            'ordering_department', 'ordered_by'
        ).filter(is_deleted=False)

        if hasattr(user, 'hospital') and user.hospital:
            queryset = queryset.filter(hospital=user.hospital)

        modality = self.request.query_params.get('modality')
        if modality:
            queryset = queryset.filter(modality__modality_type=modality)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        return queryset.order_by('-created_at')

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get summary statistics for radiology orders."""
        from django.db.models import Count
        queryset = self.get_queryset().filter(
            status__in=['ordered', 'scheduled', 'in_progress']
        )

        stats = queryset.values('modality__modality_type').annotate(
            count=Count('id')
        )

        result = {
            'pet-ct': 0,
            'ct': 0,
            'mri': 0,
            'xray': 0,
            'ultrasound': 0,
            'mammography': 0,
        }

        for item in stats:
            modality_type = item['modality__modality_type']
            if modality_type == 'pet':
                result['pet-ct'] = item['count']
            elif modality_type in result:
                result[modality_type] = item['count']

        return Response(result)
