from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from core.pagination import TabulatorPagination

from .models import (
    ClinicalNote,
    Medication,
    MedicationOrder,
    PatientDiagnosis,
    PatientProcedure,
    VitalSign,
)
from .serializers import (
    ClinicalNoteCreateSerializer,
    ClinicalNoteDetailSerializer,
    ClinicalNoteListSerializer,
    MedicationOrderListSerializer,
    MedicationSerializer,
    PatientDiagnosisListSerializer,
    PatientProcedureListSerializer,
    VitalSignListSerializer,
)


class PatientDiagnosisViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination

    tabulator_sort_fields = ['diagnosed_at', 'diagnosis_type', 'clinical_status', 'is_primary']
    tabulator_filter_fields = ['diagnosis_type', 'clinical_status', 'is_primary']
    search_fields = [
        'diagnosis__code',
        'diagnosis__short_description',
        'diagnosis__description',
        'patient__mrn',
        'patient__first_name',
        'patient__last_name',
        'visit__visit_number',
    ]

    serializer_class = PatientDiagnosisListSerializer

    def get_queryset(self):
        queryset = (
            PatientDiagnosis.objects.filter(is_current=True)
            .select_related('patient', 'visit', 'diagnosis', 'diagnosed_by')
            .order_by('-diagnosed_at')
        )
        patient_id = self.request.query_params.get('patient')
        visit_id = self.request.query_params.get('visit')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        return queryset


class PatientProcedureViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination

    tabulator_sort_fields = ['procedure_date', 'status']
    tabulator_filter_fields = ['status']
    search_fields = [
        'procedure__code',
        'procedure__short_description',
        'procedure__description',
        'patient__mrn',
        'patient__first_name',
        'patient__last_name',
        'visit__visit_number',
    ]

    serializer_class = PatientProcedureListSerializer

    def get_queryset(self):
        queryset = (
            PatientProcedure.objects.filter(is_current=True)
            .select_related('patient', 'visit', 'procedure', 'primary_surgeon')
            .order_by('-procedure_date')
        )
        patient_id = self.request.query_params.get('patient')
        visit_id = self.request.query_params.get('visit')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        return queryset


class ClinicalNoteViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    http_method_names = ['get', 'post', 'head', 'options']

    tabulator_sort_fields = ['note_datetime', 'note_type', 'status', 'title']
    tabulator_filter_fields = ['note_type', 'status']
    search_fields = [
        'title',
        'content',
        'patient__mrn',
        'patient__first_name',
        'patient__last_name',
        'visit__visit_number',
        'author__first_name',
        'author__last_name',
    ]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ClinicalNoteDetailSerializer
        if self.action == 'create':
            return ClinicalNoteCreateSerializer
        return ClinicalNoteListSerializer

    def get_queryset(self):
        queryset = (
            ClinicalNote.objects.filter(is_current=True)
            .select_related('patient', 'visit', 'author')
            .order_by('-note_datetime')
        )
        patient_id = self.request.query_params.get('patient')
        visit_id = self.request.query_params.get('visit')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(
            author=self.request.user,
            author_role=getattr(self.request.user, 'role', ''),
            department=getattr(self.request.user, 'department', None),
        )


class VitalSignViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination

    tabulator_sort_fields = ['observed_at']
    tabulator_filter_fields = ['observation_date']
    search_fields = [
        'patient__mrn',
        'patient__first_name',
        'patient__last_name',
        'visit__visit_number',
    ]

    serializer_class = VitalSignListSerializer

    def get_queryset(self):
        queryset = (
            VitalSign.objects.filter(is_current=True)
            .select_related('patient', 'visit', 'recorded_by')
            .order_by('-observed_at')
        )
        patient_id = self.request.query_params.get('patient')
        visit_id = self.request.query_params.get('visit')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        return queryset


class MedicationViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination

    tabulator_sort_fields = ['generic_name', 'brand_name', 'form', 'strength', 'is_active']
    tabulator_filter_fields = ['form', 'controlled_substance', 'is_active', 'drug_class', 'therapeutic_class']
    search_fields = ['generic_name', 'brand_name', 'ndc', 'drug_class', 'therapeutic_class', 'strength']

    queryset = Medication.objects.all()
    serializer_class = MedicationSerializer


class MedicationOrderViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination

    tabulator_sort_fields = ['order_number', 'ordered_at', 'status', 'priority', 'start_date']
    tabulator_filter_fields = ['status', 'priority', 'prn']
    search_fields = [
        'order_number',
        'patient__mrn',
        'patient__first_name',
        'patient__last_name',
        'visit__visit_number',
        'medication__generic_name',
        'medication__brand_name',
    ]

    serializer_class = MedicationOrderListSerializer

    def get_queryset(self):
        queryset = (
            MedicationOrder.objects.filter(is_current=True)
            .select_related('patient', 'visit', 'medication', 'ordered_by')
            .order_by('-ordered_at')
        )
        patient_id = self.request.query_params.get('patient')
        visit_id = self.request.query_params.get('visit')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        return queryset
