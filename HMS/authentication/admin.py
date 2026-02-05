from django.contrib import admin
from django.contrib.auth.models import Group
from core.admin import UserAdmin
from .models import UserProxy, GroupProxy

# Unregister the default Group from "Authentication and Authorization" section
admin.site.unregister(Group)


@admin.register(UserProxy)
class AuthUserAdmin(UserAdmin):
    """Reuse the existing UserAdmin for the proxy model."""
    pass


@admin.register(GroupProxy)
class AuthGroupAdmin(admin.ModelAdmin):
    """Group admin under Authentication section."""
    list_display = ('name',)
    search_fields = ('name',)
    ordering = ('name',)
    filter_horizontal = ('permissions',)
