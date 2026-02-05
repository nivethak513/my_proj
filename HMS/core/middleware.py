"""
Core middleware for HMS (Hospital Management System).

Contains:
- AuditLogMiddleware - Logs all user actions
- RBACMiddleware - Role-Based Access Control enforcement
"""

import json
import logging
from django.utils import timezone
from django.conf import settings

audit_logger = logging.getLogger('hms.audit')
security_logger = logging.getLogger('hms.security')


class AuditLogMiddleware:
    """
    Middleware to log all user actions for HIPAA/GDPR compliance.
    Creates immutable audit records for every request.
    """
    
    # Paths to exclude from logging
    EXCLUDE_PATHS = [
        '/static/',
        '/media/',
        '/favicon.ico',
        '/__debug__/',
    ]
    
    # Methods that indicate data access/modification
    TRACKED_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Skip excluded paths
        for path in self.EXCLUDE_PATHS:
            if request.path.startswith(path):
                return self.get_response(request)
        
        # Capture request start time
        request.audit_start_time = timezone.now()
        
        # Get the response
        response = self.get_response(request)
        
        # Log the request if it's a tracked method
        if request.method in self.TRACKED_METHODS:
            self._log_request(request, response)
        
        return response
    
    def _log_request(self, request, response):
        """Log the request to the audit log."""
        try:
            user = request.user if hasattr(request, 'user') and request.user.is_authenticated else None
            
            log_data = {
                'timestamp': timezone.now().isoformat(),
                'method': request.method,
                'path': request.path,
                'query_params': dict(request.GET),
                'user_id': str(user.id) if user else None,
                'user_email': user.email if user else 'anonymous',
                'user_role': getattr(user, 'role', 'anonymous') if user else 'anonymous',
                'ip_address': self._get_client_ip(request),
                'user_agent': request.META.get('HTTP_USER_AGENT', ''),
                'session_id': request.session.session_key if hasattr(request, 'session') else '',
                'status_code': response.status_code,
                'response_time_ms': (timezone.now() - request.audit_start_time).total_seconds() * 1000,
            }
            
            # Log to audit logger
            audit_logger.info(json.dumps(log_data))
            
            # For write operations on clinical data, create database audit record
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE'] and user:
                self._create_audit_record(request, response, user, log_data)
        
        except Exception as e:
            # Log error but don't fail the request
            security_logger.error(f"Audit logging failed: {str(e)}")
    
    def _get_client_ip(self, request):
        """Get the client's IP address."""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR')
    
    def _create_audit_record(self, request, response, user, log_data):
        """Create a database audit record for write operations."""
        # Import here to avoid circular imports
        from core.models import AuditLog
        
        # Determine action type
        action_map = {
            'POST': 'create',
            'PUT': 'update',
            'PATCH': 'update',
            'DELETE': 'delete',
        }
        
        try:
            AuditLog.objects.create(
                user=user,
                user_email=user.email,
                user_role=user.role,
                action=action_map.get(request.method, 'read'),
                model_name=self._get_model_from_path(request.path),
                ip_address=log_data['ip_address'],
                user_agent=log_data['user_agent'],
                session_id=log_data['session_id'],
                hospital=getattr(user, 'hospital', None),
                department=getattr(user, 'department', None),
                query_intent=f"{request.method} {request.path}",
            )
        except Exception as e:
            security_logger.error(f"Failed to create audit record: {str(e)}")
    
    def _get_model_from_path(self, path):
        """Extract model name from URL path."""
        # Simple extraction - in production, use URL resolver
        parts = [p for p in path.split('/') if p]
        if len(parts) >= 2:
            return parts[1]  # Assuming /api/patients/ format
        return 'unknown'


class RBACMiddleware:
    """
    Middleware to enforce Role-Based Access Control (RBAC).
    Combined with Attribute-Based Access Control (ABAC) for fine-grained permissions.
    """
    
    # Paths that don't require RBAC checks
    PUBLIC_PATHS = [
        '/admin/login/',
        '/api/auth/',
        '/static/',
        '/media/',
    ]
    
    # Role-based path restrictions
    ROLE_RESTRICTIONS = {
        'doctor': [
            '/api/patients/',
            '/api/clinical/',
            '/api/laboratory/',
            '/api/dashboard/',
        ],
        'nurse': [
            '/api/patients/',
            '/api/clinical/',
            '/api/dashboard/',
        ],
        'lab_technician': [
            '/api/laboratory/',
            '/api/dashboard/',
        ],
        'radiologist': [
            '/api/laboratory/',
            '/api/dashboard/',
        ],
        'pharmacist': [
            '/api/clinical/medications/',
            '/api/dashboard/',
        ],
        'billing': [
            '/api/billing/',
            '/api/patients/',  # Read-only patient info
            '/api/dashboard/',
        ],
        'receptionist': [
            '/api/patients/',
            '/api/dashboard/',
        ],
        'admin': [
            '/api/',
        ],
        'super_admin': [
            '/',  # Full access
        ],
    }
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Skip public paths
        for path in self.PUBLIC_PATHS:
            if request.path.startswith(path):
                return self.get_response(request)
        
        # Check if user is authenticated
        if hasattr(request, 'user') and request.user.is_authenticated:
            # Check role-based access
            if not self._check_role_access(request):
                security_logger.warning(
                    f"Access denied for user {request.user.email} "
                    f"(role: {request.user.role}) to {request.path}"
                )
                from django.http import JsonResponse
                return JsonResponse({
                    'error': 'Access denied',
                    'message': 'You do not have permission to access this resource'
                }, status=403)
            
            # Check department-based access for patient data
            if '/api/patients/' in request.path or '/api/clinical/' in request.path:
                self._apply_department_filter(request)
        
        return self.get_response(request)
    
    def _check_role_access(self, request):
        """Check if user's role allows access to the requested path."""
        user_role = getattr(request.user, 'role', None)
        
        if not user_role:
            return False
        
        # Super admin has full access
        if user_role == 'super_admin':
            return True
        
        # Check if role has access to the path
        allowed_paths = self.ROLE_RESTRICTIONS.get(user_role, [])
        
        for allowed_path in allowed_paths:
            if request.path.startswith(allowed_path):
                return True
        
        return False
    
    def _apply_department_filter(self, request):
        """
        Apply department-based filtering for clinical data.
        Doctors cannot access patients outside their department by default.
        """
        user = request.user
        
        # Store department filter in request for views to use
        if user.role == 'super_admin':
            request.department_filter = None  # No filter
        elif user.role == 'admin':
            request.department_filter = None  # Hospital-wide access
        else:
            # Regular staff - restrict to their department
            request.department_filter = user.department_id
            
            # Also store any additional department access
            additional_depts = list(
                user.department_access.filter(is_active=True).values_list('department_id', flat=True)
            )
            request.accessible_departments = [user.department_id] + additional_depts if user.department_id else additional_depts
