import uuid
from django.conf import settings
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


class Printer(models.Model):
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('inactive', 'Inactive'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    printer_id = models.CharField(max_length=200, unique=True, blank=True)
    model = models.CharField(max_length=200, blank=True)
    ip_address = models.CharField(max_length=200, blank=True)
    port = models.CharField(max_length=20, blank=True)
    driver_support = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    resolution = models.CharField(max_length=100, blank=True)
    density = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='inactive')
    supported_formats = models.JSONField(default=list, blank=True)
    project_id = models.UUIDField(null=True, blank=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='printers'
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_printers'
    )
    modified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='modified_printers'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'hms_printers'
        ordering = ['name']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.printer_id:
            base_id = slugify(self.name).replace('-', '_')
            if not base_id:
                base_id = 'printer'
            printer_id = base_id
            suffix = 1
            while Printer.objects.filter(printer_id=printer_id).exclude(pk=self.pk).exists():
                printer_id = f"{base_id}_{suffix}"
                suffix += 1
            self.printer_id = printer_id
        super().save(*args, **kwargs)


class PrintJob(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('printing', 'Printing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    job_id = models.CharField(max_length=40, unique=True, blank=True)
    printer = models.ForeignKey(Printer, on_delete=models.SET_NULL, null=True, related_name='jobs')
    label = models.ForeignKey('labels.LabelTemplate', on_delete=models.SET_NULL, null=True, related_name='jobs')
    job_data = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    copies = models.PositiveIntegerField(default=1)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='print_jobs'
    )
    project_id = models.UUIDField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'hms_print_jobs'
        ordering = ['-created_at']

    def __str__(self):
        return self.job_id or str(self.id)

    def save(self, *args, **kwargs):
        if not self.job_id:
            prefix = 'jobs'
            today = timezone.now().strftime('%Y%m%d')
            count = PrintJob.objects.filter(created_at__date=timezone.now().date()).count() + 1
            self.job_id = f"{prefix}-{today}-{count:06d}"
        super().save(*args, **kwargs)


class PrintLog(models.Model):
    LOG_LEVEL_CHOICES = (
        ('info', 'Info'),
        ('warning', 'Warning'),
        ('error', 'Error'),
        ('debug', 'Debug'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    job = models.ForeignKey(PrintJob, on_delete=models.SET_NULL, null=True, blank=True, related_name='logs')
    printer = models.ForeignKey(Printer, on_delete=models.SET_NULL, null=True, related_name='logs')
    log_level = models.CharField(max_length=20, choices=LOG_LEVEL_CHOICES, default='info')
    message = models.TextField()
    details = models.JSONField(null=True, blank=True)
    source = models.CharField(max_length=100, default='system')
    recorded_at = models.DateTimeField(default=timezone.now)
    project_id = models.UUIDField(null=True, blank=True)

    class Meta:
        db_table = 'hms_print_logs'
        ordering = ['-recorded_at']

    def __str__(self):
        return f"{self.log_level.upper()}: {self.message[:50]}"
