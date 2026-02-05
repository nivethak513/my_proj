from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.pagination import TabulatorPagination

from .models import LabelTemplate
from .serializers import LabelTemplateSerializer


class LabelTemplateViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = TabulatorPagination
    serializer_class = LabelTemplateSerializer

    tabulator_sort_fields = ['name', 'created_at', 'updated_at']
    tabulator_filter_fields = ['name']
    search_fields = ['name', 'description']

    def get_queryset(self):
        queryset = LabelTemplate.objects.all().order_by('-created_at')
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

    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        template = self.get_object()
        duplicate = LabelTemplate.objects.create(
            name=f"{template.name} (Copy)",
            description=template.description,
            template_data=template.template_data,
            project_id=template.project_id,
            user=request.user,
            created_by=request.user,
            modified_by=request.user,
        )
        return Response(self.get_serializer(duplicate).data, status=status.HTTP_201_CREATED)
