from django.contrib import admin

from .models import UserSetting


@admin.register(UserSetting)
class UserSettingAdmin(admin.ModelAdmin):
    list_display = ('user', 'key', 'updated_at')
    search_fields = ('user__email', 'key')
    list_filter = ('updated_at',)
