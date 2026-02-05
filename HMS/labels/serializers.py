from rest_framework import serializers

from .models import LabelTemplate


class LabelTemplateSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()

    class Meta:
        model = LabelTemplate
        fields = [
            'id',
            'name',
            'description',
            'template_data',
            'project_id',
            'user',
            'created_by',
            'created_by_name',
            'modified_by',
            'modified_by_name',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['user', 'created_by', 'modified_by', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name() or obj.created_by.email
        return ''

    def get_modified_by_name(self, obj):
        if obj.modified_by:
            return obj.modified_by.get_full_name() or obj.modified_by.email
        return ''
