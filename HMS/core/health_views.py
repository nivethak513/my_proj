"""
HMS Health Check Views
For container orchestration and monitoring
"""
from django.http import JsonResponse
from django.db import connection
from django.core.cache import cache
import time


def health_check(request):
    """
    Basic health check endpoint for load balancers and container orchestration.
    Returns 200 if the application is running.
    """
    return JsonResponse({
        'status': 'healthy',
        'service': 'hms',
        'timestamp': time.time()
    })


def readiness_check(request):
    """
    Readiness probe - checks if the application is ready to receive traffic.
    Verifies database and cache connectivity.
    """
    checks = {
        'database': False,
        'cache': False,
    }
    errors = []
    
    # Check database connection
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            checks['database'] = True
    except Exception as e:
        errors.append(f'Database: {str(e)}')
    
    # Check cache connection
    try:
        cache.set('health_check', 'ok', 10)
        if cache.get('health_check') == 'ok':
            checks['cache'] = True
    except Exception as e:
        errors.append(f'Cache: {str(e)}')
    
    all_healthy = all(checks.values())
    status_code = 200 if all_healthy else 503
    
    return JsonResponse({
        'status': 'ready' if all_healthy else 'not_ready',
        'checks': checks,
        'errors': errors if errors else None,
        'timestamp': time.time()
    }, status=status_code)


def liveness_check(request):
    """
    Liveness probe - checks if the application should be restarted.
    Only checks if the Python process is responsive.
    """
    return JsonResponse({
        'status': 'alive',
        'timestamp': time.time()
    })
