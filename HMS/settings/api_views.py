from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import UserSetting


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def user_setting(request, key):
    if request.method == 'GET':
        setting = UserSetting.objects.filter(user=request.user, key=key).first()
        if not setting:
            return Response({'key': key, 'data': {}}, status=status.HTTP_200_OK)
        return Response({
            'key': setting.key,
            'data': setting.data,
            'updated_at': setting.updated_at
        }, status=status.HTTP_200_OK)

    data = request.data.get('data', {})
    setting, _ = UserSetting.objects.update_or_create(
        user=request.user,
        key=key,
        defaults={'data': data}
    )
    return Response({
        'key': setting.key,
        'data': setting.data,
        'updated_at': setting.updated_at
    }, status=status.HTTP_200_OK)
