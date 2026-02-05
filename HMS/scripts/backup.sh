#!/bin/bash
# ============================================
# HMS - Database Backup Script
# Run via cron for automated backups
# ============================================

set -e

# Configuration
APP_DIR="${APP_DIR:-/opt/hms}"
BACKUP_DIR="${BACKUP_DIR:-/opt/hms-backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}Starting HMS backup...${NC}"

# Create backup directory if not exists
mkdir -p "$BACKUP_DIR"

# Change to app directory
cd "$APP_DIR"

# Check if database container is running
if ! docker-compose ps | grep -q "hms-db.*Up"; then
    echo -e "${RED}ERROR: Database container is not running${NC}"
    exit 1
fi

# Backup database
echo -e "${YELLOW}Backing up PostgreSQL database...${NC}"
DB_BACKUP_FILE="$BACKUP_DIR/hms_db_${TIMESTAMP}.sql"
docker-compose exec -T db pg_dump -U hms_user hms_db > "$DB_BACKUP_FILE"

# Compress backup
gzip "$DB_BACKUP_FILE"
DB_BACKUP_FILE="${DB_BACKUP_FILE}.gz"

# Backup media files
echo -e "${YELLOW}Backing up media files...${NC}"
MEDIA_BACKUP_FILE="$BACKUP_DIR/hms_media_${TIMESTAMP}.tar.gz"
docker-compose exec -T web tar czf - /app/media 2>/dev/null > "$MEDIA_BACKUP_FILE" || true

# Calculate backup sizes
DB_SIZE=$(du -h "$DB_BACKUP_FILE" | cut -f1)
MEDIA_SIZE=$(du -h "$MEDIA_BACKUP_FILE" 2>/dev/null | cut -f1 || echo "0")

# Remove old backups
echo -e "${YELLOW}Removing backups older than ${RETENTION_DAYS} days...${NC}"
find "$BACKUP_DIR" -name "hms_db_*.sql.gz" -mtime +$RETENTION_DAYS -delete
find "$BACKUP_DIR" -name "hms_media_*.tar.gz" -mtime +$RETENTION_DAYS -delete

# List recent backups
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}Backup completed successfully!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "Database backup: $DB_BACKUP_FILE ($DB_SIZE)"
echo -e "Media backup: $MEDIA_BACKUP_FILE ($MEDIA_SIZE)"
echo ""
echo -e "Recent backups:"
ls -lh "$BACKUP_DIR"/*.gz 2>/dev/null | tail -10

# Optional: Upload to remote storage (uncomment and configure as needed)
# echo -e "${YELLOW}Uploading to remote storage...${NC}"
# aws s3 cp "$DB_BACKUP_FILE" s3://your-bucket/hms-backups/
# aws s3 cp "$MEDIA_BACKUP_FILE" s3://your-bucket/hms-backups/
