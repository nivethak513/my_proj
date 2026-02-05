from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.pagination import TabulatorPagination
from patients.models import Patient

from labels.models import LabelTemplate
from .models import Printer, PrintJob, PrintLog
from .serializers import (
    PrinterSerializer,
    PrintJobSerializer,
    PrintLogSerializer,
)


class PrinterViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = PrinterSerializer

    tabulator_sort_fields = ['name', 'status', 'created_at']
    tabulator_filter_fields = ['status']
    search_fields = ['name', 'model', 'ip_address']

    def get_queryset(self):
        queryset = Printer.objects.all().order_by('name')
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(name__icontains=search)
        return queryset

    def perform_create(self, serializer):
        serializer.save(
            user=self.request.user,
            created_by=self.request.user,
            modified_by=self.request.user
        )

    def perform_update(self, serializer):
        serializer.save(modified_by=self.request.user)


class PrintJobViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = PrintJobSerializer

    tabulator_sort_fields = ['created_at', 'status', 'job_id']
    tabulator_filter_fields = ['status', 'printer']
    search_fields = ['job_id']

    def get_queryset(self):
        queryset = PrintJob.objects.all().select_related('printer', 'label').order_by('-created_at')
        status_filter = self.request.query_params.get('status')
        printer_filter = self.request.query_params.get('printer')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if printer_filter:
            queryset = queryset.filter(printer_id=printer_filter)
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PrintLogViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = PrintLogSerializer

    tabulator_sort_fields = ['recorded_at', 'log_level']
    tabulator_filter_fields = ['log_level']

    def get_queryset(self):
        queryset = PrintLog.objects.all().select_related('printer', 'job').order_by('-recorded_at')
        log_level = self.request.query_params.get('log_level')
        printer_filter = self.request.query_params.get('printer')
        if log_level:
            queryset = queryset.filter(log_level=log_level)
        if printer_filter:
            queryset = queryset.filter(printer_id=printer_filter)
        return queryset


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def print_patient_label(request):
    """
    Create a print job for a patient label.
    Expects: patient_id, printer_id, label_id, copies
    """
    patient_id = request.data.get('patient_id')
    printer_id = request.data.get('printer_id')
    label_id = request.data.get('label_id')
    copies = int(request.data.get('copies', 1))

    if not patient_id or not printer_id or not label_id:
        return Response(
            {'error': 'patient_id, printer_id, and label_id are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        patient = Patient.objects.get(id=patient_id)
    except Patient.DoesNotExist:
        return Response({'error': 'Patient not found'}, status=status.HTTP_404_NOT_FOUND)

    try:
        printer = Printer.objects.get(id=printer_id)
    except Printer.DoesNotExist:
        return Response({'error': 'Printer not found'}, status=status.HTTP_404_NOT_FOUND)

    try:
        label = LabelTemplate.objects.get(id=label_id)
    except LabelTemplate.DoesNotExist:
        return Response({'error': 'Label template not found'}, status=status.HTTP_404_NOT_FOUND)

    job_payload = {
        'patient': {
            'id': str(patient.id),
            'mrn': patient.mrn,
            'full_name': patient.full_name,
            'first_name': patient.first_name,
            'last_name': patient.last_name,
            'date_of_birth': patient.date_of_birth.isoformat(),
            'gender': patient.gender,
            'barcode_id': patient.barcode_id,
            'phone': patient.phone,
        },
        'label_template': label.template_data,
    }

    job = PrintJob.objects.create(
        printer=printer,
        label=label,
        job_data=job_payload,
        copies=copies,
        status='pending',
        user=request.user
    )

    return Response(PrintJobSerializer(job).data, status=status.HTTP_201_CREATED)
