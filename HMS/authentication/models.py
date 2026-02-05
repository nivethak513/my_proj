from django.contrib.auth.models import Group
from core.models import User


class UserProxy(User):
    """Proxy model to move User to Authentication section in admin."""
    class Meta:
        proxy = True
        verbose_name = 'User'
        verbose_name_plural = 'Users'


class GroupProxy(Group):
    """Proxy model to move Group to Authentication section in admin."""
    class Meta:
        proxy = True
        app_label = 'authentication'
        verbose_name = 'Group'
        verbose_name_plural = 'Groups'
