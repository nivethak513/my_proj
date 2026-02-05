"""
Custom pagination for HMS (Hospital Management System).

Implements:
- Cursor-based pagination (keyset pagination) for large datasets
- OFFSET pagination allowed only for shallow pages
- Performance-optimized for PostgreSQL
"""

from base64 import b64encode, b64decode
import json
from urllib.parse import urlencode

from rest_framework.pagination import BasePagination, CursorPagination
from rest_framework.response import Response
from rest_framework.utils.urls import replace_query_param, remove_query_param
from django.conf import settings


class CursorPaginationWithCount(CursorPagination):
    """
    Cursor-based pagination with total count.
    
    Uses keyset pagination for performance with large datasets.
    Only uses OFFSET for shallow pages (< 1000 records).
    """
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 100
    ordering = '-created_at'  # Must be deterministic
    cursor_query_param = 'cursor'
    
    def paginate_queryset(self, queryset, request, view=None):
        """Paginate the queryset."""
        self.request = request
        self.view = view
        
        # Get page size
        self.page_size = self.get_page_size(request)
        
        # Check if we're using offset pagination (for shallow pages)
        page_number = request.query_params.get('page')
        if page_number is not None:
            return self._paginate_with_offset(queryset, request, int(page_number))
        
        # Use cursor pagination
        return super().paginate_queryset(queryset, request, view)
    
    def _paginate_with_offset(self, queryset, request, page_number):
        """
        OFFSET pagination for shallow pages only.
        Limited to first 20 pages (1000 records with page_size=50).
        """
        max_offset_pages = 20
        
        if page_number > max_offset_pages:
            # Force cursor pagination for deep pages
            from rest_framework.exceptions import ParseError
            raise ParseError(
                f"OFFSET pagination is limited to the first {max_offset_pages} pages. "
                "Please use cursor-based pagination for deeper navigation."
            )
        
        self.count = queryset.count()
        
        offset = (page_number - 1) * self.page_size
        self.offset = offset
        self.page_number = page_number
        
        return list(queryset[offset:offset + self.page_size])
    
    def get_paginated_response(self, data):
        """Return paginated response with navigation links."""
        if hasattr(self, 'page_number'):
            # OFFSET pagination response
            return Response({
                'count': self.count,
                'page': self.page_number,
                'page_size': self.page_size,
                'total_pages': (self.count + self.page_size - 1) // self.page_size,
                'next': self._get_next_page_link(),
                'previous': self._get_previous_page_link(),
                'results': data,
            })
        
        # Cursor pagination response
        return Response({
            'next': self.get_next_link(),
            'previous': self.get_previous_link(),
            'page_size': self.page_size,
            'results': data,
        })
    
    def _get_next_page_link(self):
        """Get next page link for OFFSET pagination."""
        if self.offset + self.page_size >= self.count:
            return None
        url = self.request.build_absolute_uri()
        return replace_query_param(url, 'page', self.page_number + 1)
    
    def _get_previous_page_link(self):
        """Get previous page link for OFFSET pagination."""
        if self.page_number <= 1:
            return None
        url = self.request.build_absolute_uri()
        return replace_query_param(url, 'page', self.page_number - 1)


class TabulatorPagination(BasePagination):
    """
    Pagination specifically optimized for Tabulator.js remote mode.
    
    Supports:
    - Server-side pagination (page, size)
    - Server-side sorting (sort[0][field], sort[0][dir])
    - Server-side filtering (filter[0][field], filter[0][type], filter[0][value])
    
    Returns data in Tabulator's expected format.
    """
    
    page_query_param = 'page'
    page_size_query_param = 'size'
    default_page_size = 50
    max_page_size = 100
    
    # Whitelisted sortable/filterable fields (to be set per view)
    allowed_sort_fields = []
    allowed_filter_fields = []
    
    def paginate_queryset(self, queryset, request, view=None):
        """
        Paginate, sort, and filter the queryset for Tabulator.
        """
        self.request = request
        self.view = view
        
        # Get allowed fields from view
        self.allowed_sort_fields = getattr(view, 'tabulator_sort_fields', [])
        self.allowed_filter_fields = getattr(view, 'tabulator_filter_fields', [])
        
        # Apply search (simple search param)
        queryset = self._apply_search(queryset, request, view)
        
        # Apply filters
        queryset = self._apply_filters(queryset, request)
        
        # Apply sorting
        queryset = self._apply_sorting(queryset, request)
        
        # Get total count after filtering
        self.count = queryset.count()
        
        # Get pagination params
        self.page = self._get_page_number(request)
        self.page_size = self._get_page_size(request)
        
        # Calculate offset
        offset = (self.page - 1) * self.page_size
        
        # Return paginated slice
        return list(queryset[offset:offset + self.page_size])
    
    def _apply_search(self, queryset, request, view):
        """
        Apply search based on 'search' query param.
        
        Uses search_fields defined on the view (similar to DRF SearchFilter).
        """
        from django.db.models import Q
        
        search_term = request.query_params.get('search', '').strip()
        if not search_term:
            return queryset

        terms = [t for t in search_term.split() if t]
        if not terms:
            return queryset
        
        # Get search fields from view
        search_fields = getattr(view, 'search_fields', [])
        if not search_fields:
            # Fallback to filter fields if no search_fields defined
            search_fields = getattr(view, 'tabulator_filter_fields', [])
        
        if not search_fields:
            return queryset
        
        q = Q()
        for term in terms:
            q_term = Q()
            for field in search_fields:
                lookup = f'{field}__icontains'
                q_term |= Q(**{lookup: term})
            q &= q_term

        return queryset.filter(q)
    
    def _get_page_number(self, request):
        """Get page number from request."""
        try:
            page = int(request.query_params.get(self.page_query_param, 1))
            return max(1, page)
        except (TypeError, ValueError):
            return 1
    
    def _get_page_size(self, request):
        """Get page size from request."""
        try:
            size = int(request.query_params.get(self.page_size_query_param, self.default_page_size))
            return min(max(1, size), self.max_page_size)
        except (TypeError, ValueError):
            return self.default_page_size
    
    def _apply_sorting(self, queryset, request):
        """
        Apply sorting based on Tabulator sort params.
        
        Tabulator sends: sort[0][field]=name&sort[0][dir]=asc
        """
        sort_params = []
        index = 0
        
        while True:
            field = request.query_params.get(f'sort[{index}][field]')
            direction = request.query_params.get(f'sort[{index}][dir]', 'asc')
            
            if field is None:
                break
            
            # Validate field is allowed
            if field not in self.allowed_sort_fields:
                index += 1
                continue
            
            # Build order_by string
            if direction.lower() == 'desc':
                sort_params.append(f'-{field}')
            else:
                sort_params.append(field)
            
            index += 1
        
        if sort_params:
            queryset = queryset.order_by(*sort_params)
        
        return queryset
    
    def _apply_filters(self, queryset, request):
        """
        Apply filtering based on Tabulator filter params.
        
        Tabulator sends: filter[0][field]=name&filter[0][type]=like&filter[0][value]=John
        
        Supported filter types:
        - = : Exact match
        - like : Contains (icontains)
        - starts : Starts with (istartswith)
        - ends : Ends with (iendswith)
        - > : Greater than
        - >= : Greater than or equal
        - < : Less than
        - <= : Less than or equal
        - != : Not equal
        """
        index = 0
        
        while True:
            field = request.query_params.get(f'filter[{index}][field]')
            filter_type = request.query_params.get(f'filter[{index}][type]', '=')
            value = request.query_params.get(f'filter[{index}][value]')
            
            if field is None:
                break
            
            # Validate field is allowed
            if field not in self.allowed_filter_fields:
                index += 1
                continue
            
            # Skip empty values
            if value is None or value == '':
                index += 1
                continue
            
            # Build filter
            queryset = self._apply_single_filter(queryset, field, filter_type, value)
            
            index += 1
        
        return queryset
    
    def _apply_single_filter(self, queryset, field, filter_type, value):
        """Apply a single filter to the queryset."""
        filter_mapping = {
            '=': '',
            'like': '__icontains',
            'starts': '__istartswith',
            'ends': '__iendswith',
            '>': '__gt',
            '>=': '__gte',
            '<': '__lt',
            '<=': '__lte',
            '!=': '',  # Handled separately
        }
        
        suffix = filter_mapping.get(filter_type, '')
        
        if filter_type == '!=':
            return queryset.exclude(**{field: value})
        
        return queryset.filter(**{f'{field}{suffix}': value})
    
    def get_paginated_response(self, data):
        """
        Return response in Tabulator's expected format.
        
        Tabulator expects:
        {
            "last_page": 10,
            "data": [...]
        }
        """
        total_pages = (self.count + self.page_size - 1) // self.page_size if self.count > 0 else 1
        
        return Response({
            'last_page': total_pages,
            'last_row': self.count,
            'current_page': self.page,
            'page_size': self.page_size,
            'data': data,
        })


class KeysetPagination(BasePagination):
    """
    Pure keyset pagination for maximum performance.
    
    Uses indexed columns for efficient pagination without counting.
    Best for infinite scroll or very large datasets.
    """
    
    page_size = 50
    cursor_query_param = 'after'
    
    # Must be set by the view - columns used for keyset
    keyset_fields = ['id']  # e.g., ['created_at', 'id'] for time-series data
    
    def paginate_queryset(self, queryset, request, view=None):
        """Paginate using keyset."""
        self.request = request
        self.view = view
        
        # Get keyset fields from view
        self.keyset_fields = getattr(view, 'keyset_fields', ['id'])
        
        # Get cursor
        cursor = request.query_params.get(self.cursor_query_param)
        
        if cursor:
            cursor_values = self._decode_cursor(cursor)
            queryset = self._apply_keyset_filter(queryset, cursor_values)
        
        # Fetch one extra to determine if there's a next page
        results = list(queryset[:self.page_size + 1])
        
        self.has_next = len(results) > self.page_size
        if self.has_next:
            results = results[:-1]
        
        self.results = results
        
        return results
    
    def _decode_cursor(self, cursor):
        """Decode cursor from base64 JSON."""
        try:
            decoded = b64decode(cursor.encode('utf-8')).decode('utf-8')
            return json.loads(decoded)
        except Exception:
            return {}
    
    def _encode_cursor(self, values):
        """Encode cursor values to base64 JSON."""
        encoded = json.dumps(values)
        return b64encode(encoded.encode('utf-8')).decode('utf-8')
    
    def _apply_keyset_filter(self, queryset, cursor_values):
        """Apply keyset filter based on cursor values."""
        from django.db.models import Q
        
        # Build keyset comparison
        # For (created_at, id) ordering, we want:
        # (created_at > cursor_created_at) OR
        # (created_at = cursor_created_at AND id > cursor_id)
        
        q = Q()
        for i, field in enumerate(self.keyset_fields):
            if field not in cursor_values:
                continue
            
            condition = Q(**{f'{field}__gt': cursor_values[field]})
            
            # Add equality conditions for preceding fields
            for j in range(i):
                prev_field = self.keyset_fields[j]
                if prev_field in cursor_values:
                    condition &= Q(**{prev_field: cursor_values[prev_field]})
            
            q |= condition
        
        return queryset.filter(q)
    
    def _get_cursor_for_item(self, item):
        """Get cursor values for an item."""
        values = {}
        for field in self.keyset_fields:
            value = getattr(item, field, None)
            if value is not None:
                # Handle special types
                if hasattr(value, 'isoformat'):
                    value = value.isoformat()
                elif hasattr(value, 'hex'):
                    value = str(value)
                values[field] = value
        return values
    
    def get_paginated_response(self, data):
        """Return paginated response with next cursor."""
        next_cursor = None
        
        if self.has_next and self.results:
            last_item = self.results[-1]
            cursor_values = self._get_cursor_for_item(last_item)
            next_cursor = self._encode_cursor(cursor_values)
        
        return Response({
            'next_cursor': next_cursor,
            'has_next': self.has_next,
            'page_size': self.page_size,
            'results': data,
        })
