from rest_framework import serializers

from .models import Printer, PrintJob, PrintLog


class PrinterSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Printer
        fields = [
            'id',
            'name',
            'printer_id',
            'model',
            'ip_address',
            'port',
            'driver_support',
            'description',
            'resolution',
            'density',
            'status',
            'supported_formats',
            'project_id',
            'user',
            'created_by',
            'created_by_name',
            'modified_by',
            'modified_by_name',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['printer_id', 'user', 'created_by', 'modified_by', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name() or obj.created_by.email
        return ''

    def get_modified_by_name(self, obj):
        if obj.modified_by:
            return obj.modified_by.get_full_name() or obj.modified_by.email
        return ''


class PrintJobSerializer(serializers.ModelSerializer):
    printer_name = serializers.CharField(source='printer.name', read_only=True)
    label_name = serializers.CharField(source='label.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PrintJob
        fields = [
            'id',
            'job_id',
            'printer',
            'printer_name',
            'label',
            'label_name',
            'job_data',
            'status',
            'copies',
            'project_id',
            'user',
            'created_by_name',
            'modified_by_name',
            'created_at',
            'updated_at',
            'completed_at',
        ]
        read_only_fields = ['job_id', 'user', 'created_at', 'updated_at', 'completed_at']

    def get_created_by_name(self, obj):
        if obj.user:
            return obj.user.get_full_name() or obj.user.email
        return ''

    def get_modified_by_name(self, obj):
        if obj.user:
            return obj.user.get_full_name() or obj.user.email
        return ''


class PrintLogSerializer(serializers.ModelSerializer):
    printer_name = serializers.CharField(source='printer.name', read_only=True)
    job_id_display = serializers.CharField(source='job.job_id', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    modified_by_name = serializers.SerializerMethodField()
    created_at = serializers.SerializerMethodField()
    updated_at = serializers.SerializerMethodField()

    class Meta:
        model = PrintLog
        fields = [
            'id',
            'job',
            'job_id_display',
            'printer',
            'printer_name',
            'log_level',
            'message',
            'details',
            'source',
            'recorded_at',
            'project_id',
            'created_by_name',
            'modified_by_name',
            'created_at',
            'updated_at',
        ]

    def get_created_by_name(self, obj):
        return obj.source or ''

    def get_modified_by_name(self, obj):
        return obj.source or ''

    def get_created_at(self, obj):
        return obj.recorded_at

    def get_updated_at(self, obj):
        return obj.recorded_at
