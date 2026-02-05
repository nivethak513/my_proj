#!/bin/bash
set -e

# ============================================
# HMS Docker Entrypoint Script
# ============================================

echo "============================================"
echo "HMS - Enterprise Hospital Management System"
echo "============================================"

# Function to wait for service
wait_for_service() {
    local host=$1
    local port=$2
    local service=$3
    local max_attempts=30
    local attempt=1

    echo "Waiting for $service ($host:$port)..."
    
    while ! nc -z "$host" "$port" 2>/dev/null; do
        if [ $attempt -ge $max_attempts ]; then
            echo "ERROR: $service is not available after $max_attempts attempts"
            exit 1
        fi
        echo "Attempt $attempt/$max_attempts: $service not ready, waiting..."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo "$service is available!"
}

# Wait for PostgreSQL if using it
if [ "$USE_POSTGRES" = "true" ]; then
    wait_for_service "${POSTGRES_HOST:-db}" "${POSTGRES_PORT:-5432}" "PostgreSQL"
fi

# Wait for Redis if configured
if [ -n "$REDIS_URL" ]; then
    REDIS_HOST=$(echo "$REDIS_URL" | sed -e 's|redis://||' -e 's|:.*||')
    REDIS_PORT=$(echo "$REDIS_URL" | sed -e 's|.*:||' -e 's|/.*||')
    wait_for_service "${REDIS_HOST:-redis}" "${REDIS_PORT:-6379}" "Redis"
fi

# Run database migrations
echo "Running database migrations..."
python manage.py migrate --noinput

# Collect static files
echo "Collecting static files..."
python manage.py collectstatic --noinput --clear

# Create superuser if specified (for initial setup)
if [ -n "$DJANGO_SUPERUSER_EMAIL" ] && [ -n "$DJANGO_SUPERUSER_PASSWORD" ]; then
    echo "Creating superuser if not exists..."
    python manage.py shell << EOF
from django.contrib.auth import get_user_model
User = get_user_model()
if not User.objects.filter(email='$DJANGO_SUPERUSER_EMAIL').exists():
    User.objects.create_superuser(
        email='$DJANGO_SUPERUSER_EMAIL',
        password='$DJANGO_SUPERUSER_PASSWORD',
        first_name='${DJANGO_SUPERUSER_FIRSTNAME:-Admin}',
        last_name='${DJANGO_SUPERUSER_LASTNAME:-User}'
    )
    print('Superuser created successfully')
else:
    print('Superuser already exists')
EOF
fi

# Create logs directory if it doesn't exist
mkdir -p /app/logs

echo "============================================"
echo "Starting HMS Application..."
echo "============================================"

# Execute the main command
exec "$@"
