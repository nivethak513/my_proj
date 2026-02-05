"""
Custom exception handler for HMS API.
"""

from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
import logging

security_logger = logging.getLogger('hms.security')


def custom_exception_handler(exc, context):
    """Custom exception handler that logs security events and sanitizes errors."""
    
    # Call REST framework's default exception handler first
    response = exception_handler(exc, context)
    
    # Get request info for logging
    request = context.get('request')
    view = context.get('view')
    
    if response is not None:
        # Log security-related errors
        if response.status_code in [401, 403]:
            security_logger.warning(
                f"Security event: {response.status_code} | "
                f"User: {getattr(request.user, 'email', 'anonymous')} | "
                f"Path: {request.path} | "
                f"Method: {request.method}"
            )
        
        # Sanitize error messages for production
        if response.status_code >= 500:
            # Don't expose internal errors to clients
            response.data = {
                'error': 'An internal error occurred',
                'code': 'INTERNAL_ERROR'
            }
            security_logger.error(
                f"Internal error: {exc} | Path: {request.path} | View: {view}"
            )
    
    else:
        # Handle unhandled exceptions
        security_logger.error(
            f"Unhandled exception: {exc} | "
            f"Path: {getattr(request, 'path', 'unknown')} | "
            f"View: {view}"
        )
        
        response = Response(
            {
                'error': 'An unexpected error occurred',
                'code': 'UNEXPECTED_ERROR'
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    
    return response
