#!/bin/bash
# ============================================
# HMS - Production Deployment Script
# Run this on your Ubuntu server
# ============================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}HMS - Enterprise Hospital Management System${NC}"
echo -e "${GREEN}Production Deployment Script${NC}"
echo -e "${GREEN}============================================${NC}"

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    echo -e "${YELLOW}Warning: Running as root. Consider using a non-root user with sudo.${NC}"
fi

# Configuration
APP_DIR="${APP_DIR:-/opt/hms}"
BACKUP_DIR="${BACKUP_DIR:-/opt/hms-backups}"

# Create directories
echo -e "${YELLOW}Creating directories...${NC}"
sudo mkdir -p "$APP_DIR"
sudo mkdir -p "$BACKUP_DIR"

# Change to app directory
cd "$APP_DIR"

# Check for .env file
if [ ! -f ".env" ]; then
    echo -e "${RED}ERROR: .env file not found in $APP_DIR${NC}"
    echo -e "${YELLOW}Please copy .env.production.example to .env and configure it.${NC}"
    exit 1
fi

# Backup existing database (if exists)
if docker-compose ps 2>/dev/null | grep -q "hms-db"; then
    echo -e "${YELLOW}Backing up database...${NC}"
    BACKUP_FILE="$BACKUP_DIR/hms_db_$(date +%Y%m%d_%H%M%S).sql"
    docker-compose exec -T db pg_dump -U hms_user hms_db > "$BACKUP_FILE" || true
    echo -e "${GREEN}Database backed up to: $BACKUP_FILE${NC}"
fi

# Pull latest images
echo -e "${YELLOW}Pulling latest Docker images...${NC}"
docker-compose pull

# Stop existing services gracefully
echo -e "${YELLOW}Stopping existing services...${NC}"
docker-compose down --remove-orphans || true

# Start services
echo -e "${YELLOW}Starting services...${NC}"
docker-compose up -d

# Wait for services to be healthy
echo -e "${YELLOW}Waiting for services to be healthy...${NC}"
sleep 10

# Check service status
echo -e "${YELLOW}Checking service status...${NC}"
docker-compose ps

# Run health check
echo -e "${YELLOW}Running health check...${NC}"
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -sf http://localhost/health/ > /dev/null 2>&1; then
        echo -e "${GREEN}Health check passed!${NC}"
        break
    fi
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "Waiting for application to be ready... ($RETRY_COUNT/$MAX_RETRIES)"
    sleep 5
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo -e "${RED}Health check failed after $MAX_RETRIES attempts${NC}"
    echo -e "${YELLOW}Checking logs...${NC}"
    docker-compose logs --tail=50 web
    exit 1
fi

# Cleanup old images
echo -e "${YELLOW}Cleaning up old Docker images...${NC}"
docker image prune -af --filter "until=168h" || true

# Cleanup old backups (keep last 7 days)
echo -e "${YELLOW}Cleaning up old backups...${NC}"
find "$BACKUP_DIR" -name "*.sql" -mtime +7 -delete || true

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}Deployment completed successfully!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "Service URLs:"
echo -e "  - Application: http://localhost"
echo -e "  - Health Check: http://localhost/health/"
echo ""
echo -e "Useful commands:"
echo -e "  - View logs: docker-compose logs -f"
echo -e "  - Check status: docker-compose ps"
echo -e "  - Restart: docker-compose restart"
echo -e "  - Stop: docker-compose down"
