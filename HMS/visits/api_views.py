"""API views for visits app."""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone

from core.pagination import TabulatorPagination
from .models import Visit, Transfer
from .serializers import (
    VisitListSerializer, VisitDetailSerializer, VisitCreateSerializer,
    BedAllocationSerializer, TransferSerializer, DischargeSerializer
)


class VisitViewSet(viewsets.ModelViewSet):
    """API endpoint for patient visits."""

    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination

    tabulator_sort_fields = [
        'visit_number', 'visit_date', 'created_at', 'status', 'visit_type'
    ]
    tabulator_filter_fields = [
        'visit_number', 'status', 'visit_type', 'department',
        'visit_date', 'attending_doctor', 'barcode_id'
    ]
    search_fields = [
        'visit_number', 'barcode_id', 'patient__mrn',
        'patient__first_name', 'patient__last_name'
    ]

    def get_queryset(self):
        queryset = Visit.objects.filter(is_current=True).select_related(
            'patient', 'hospital', 'department', 'ward', 'bed',
            'attending_doctor', 'primary_nurse'
        )

        if hasattr(self.request, 'accessible_departments'):
            queryset = queryset.filter(
                department_id__in=self.request.accessible_departments
            )

        return queryset.order_by('-visit_date')

    def get_serializer_class(self):
        if self.action == 'list':
            return VisitListSerializer
        elif self.action == 'create':
            return VisitCreateSerializer
        return VisitDetailSerializer

    @action(detail=True, methods=['post'])
    def transition(self, request, pk=None):
        visit = self.get_object()
        new_status = request.data.get('status')

        if not new_status:
            return Response(
                {'error': 'status is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            visit.transition_status(new_status, request.user)
            serializer = VisitDetailSerializer(visit)
            return Response(serializer.data)
        except ValueError as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['get'])
    def samples(self, request, pk=None):
        from laboratory.models import Sample
        from laboratory.serializers import SampleSerializer

        visit = self.get_object()
        samples = Sample.objects.filter(visit=visit, is_current=True)

        serializer = SampleSerializer(samples, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def lab_orders(self, request, pk=None):
        from laboratory.models import LabOrder
        from laboratory.serializers import LabOrderListSerializer

        visit = self.get_object()
        orders = LabOrder.objects.filter(visit=visit, is_current=True)

        serializer = LabOrderListSerializer(orders, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def bed_history(self, request, pk=None):
        visit = self.get_object()
        allocations = visit.bed_allocations.order_by('-allocated_at')

        serializer = BedAllocationSerializer(allocations, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def transfer(self, request, pk=None):
        visit = self.get_object()

        from_department = visit.department
        to_department_id = request.data.get('to_department')
        reason = request.data.get('reason', '')

        if not to_department_id:
            return Response(
                {'error': 'to_department is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        transfer = Transfer.objects.create(
            visit=visit,
            from_department=from_department,
            from_ward=visit.ward,
            from_bed=visit.bed,
            to_department_id=to_department_id,
            transfer_reason=reason,
            requested_by=request.user
        )

        serializer = TransferSerializer(transfer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class TransferViewSet(viewsets.ModelViewSet):
    """API endpoint for patient transfers."""

    permission_classes = [IsAuthenticated]
    serializer_class = TransferSerializer
    pagination_class = TabulatorPagination

    def get_queryset(self):
        return Transfer.objects.filter(is_deleted=False).select_related(
            'visit', 'from_department', 'to_department',
            'requested_by', 'approved_by'
        )

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        transfer = self.get_object()

        if transfer.status != 'requested':
            return Response(
                {'error': 'Transfer is not in requested status'},
                status=status.HTTP_400_BAD_REQUEST
            )

        transfer.status = 'approved'
        transfer.approved_by = request.user
        transfer.save()

        serializer = self.get_serializer(transfer)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        transfer = self.get_object()

        if transfer.status not in ['approved', 'in_transit']:
            return Response(
                {'error': 'Transfer is not approved or in transit'},
                status=status.HTTP_400_BAD_REQUEST
            )

        visit = transfer.visit
        visit.department = transfer.to_department
        visit.ward = transfer.to_ward
        visit.bed = transfer.to_bed
        visit.save()

        transfer.status = 'completed'
        transfer.transferred_at = timezone.now()
        transfer.save()

        serializer = self.get_serializer(transfer)
        return Response(serializer.data)
