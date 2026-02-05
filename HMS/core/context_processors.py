"""
HMS Context Processor.
"""


def hms_context(request):
    """Add common context variables for all templates."""
    context = {
        'hms_name': 'Enterprise Hospital Management System',
        'hms_version': '1.0.0',
    }
    
    if hasattr(request, 'user') and request.user.is_authenticated:
        context['user_role'] = getattr(request.user, 'role', 'unknown')
        context['user_department'] = getattr(request.user, 'department', None)
        context['user_hospital'] = getattr(request.user, 'hospital', None)
    
    return context
