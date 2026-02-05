#!/bin/bash
# ============================================
# HMS - SSL Certificate Setup Script
# Uses Let's Encrypt for free SSL certificates
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check arguments
if [ -z "$1" ]; then
    echo -e "${RED}Usage: $0 <domain> [email]${NC}"
    echo -e "Example: $0 hms.example.com admin@example.com"
    exit 1
fi

DOMAIN="$1"
EMAIL="${2:-admin@$DOMAIN}"
APP_DIR="${APP_DIR:-/opt/hms}"
CERT_DIR="/etc/letsencrypt/live/$DOMAIN"

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}HMS - SSL Certificate Setup${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "Domain: $DOMAIN"
echo -e "Email: $EMAIL"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}Please run this script with sudo${NC}"
    exit 1
fi

# Install certbot if not present
if ! command -v certbot &> /dev/null; then
    echo -e "${YELLOW}Installing Certbot...${NC}"
    apt-get update
    apt-get install -y certbot
fi

# Stop nginx temporarily to free port 80
echo -e "${YELLOW}Stopping Nginx...${NC}"
cd "$APP_DIR"
docker-compose stop nginx || true

# Obtain certificate
echo -e "${YELLOW}Obtaining SSL certificate...${NC}"
certbot certonly \
    --standalone \
    --non-interactive \
    --agree-tos \
    --email "$EMAIL" \
    -d "$DOMAIN"

# Check if certificate was obtained
if [ ! -d "$CERT_DIR" ]; then
    echo -e "${RED}ERROR: Certificate not obtained${NC}"
    docker-compose start nginx
    exit 1
fi

# Create nginx ssl directory
mkdir -p "$APP_DIR/nginx/ssl"

# Copy certificates to nginx directory
echo -e "${YELLOW}Copying certificates...${NC}"
cp "$CERT_DIR/fullchain.pem" "$APP_DIR/nginx/ssl/"
cp "$CERT_DIR/privkey.pem" "$APP_DIR/nginx/ssl/"
chown -R root:root "$APP_DIR/nginx/ssl"
chmod 600 "$APP_DIR/nginx/ssl/privkey.pem"

# Update nginx configuration for SSL
echo -e "${YELLOW}Updating Nginx configuration...${NC}"
cat > "$APP_DIR/nginx/conf.d/hms.conf" << 'NGINX_CONF'
# ============================================
# HMS - Nginx Server Configuration (SSL Enabled)
# ============================================

upstream hms_backend {
    server web:8000;
    keepalive 32;
}

# HTTP - Redirect to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name DOMAIN_PLACEHOLDER;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://$host$request_uri;
    }
}

# HTTPS Server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name DOMAIN_PLACEHOLDER;

    # SSL Configuration
    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;
    ssl_session_timeout 1d;
    ssl_session_cache shared:SSL:50m;
    ssl_session_tickets off;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security Headers
    add_header Strict-Transport-Security "max-age=63072000" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Logging
    access_log /var/log/nginx/hms_access.log main;
    error_log /var/log/nginx/hms_error.log warn;

    # Static files
    location /static/ {
        alias /app/staticfiles/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Media files
    location /media/ {
        alias /app/media/;
        expires 7d;
        add_header Cache-Control "public";
    }

    # Health check
    location /health/ {
        proxy_pass http://hms_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        access_log off;
    }

    # WebSocket
    location /ws/ {
        proxy_pass http://hms_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400;
    }

    # Main application
    location / {
        proxy_pass http://hms_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_redirect off;
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Deny sensitive files
    location ~ /\. {
        deny all;
    }
}
NGINX_CONF

# Replace domain placeholder
sed -i "s/DOMAIN_PLACEHOLDER/$DOMAIN/g" "$APP_DIR/nginx/conf.d/hms.conf"

# Update .env with correct origins
echo -e "${YELLOW}Updating .env file...${NC}"
if [ -f "$APP_DIR/.env" ]; then
    sed -i "s|CSRF_TRUSTED_ORIGINS=.*|CSRF_TRUSTED_ORIGINS=https://$DOMAIN|g" "$APP_DIR/.env"
    sed -i "s|ALLOWED_HOSTS=.*|ALLOWED_HOSTS=$DOMAIN|g" "$APP_DIR/.env"
fi

# Start nginx
echo -e "${YELLOW}Starting Nginx...${NC}"
docker-compose up -d nginx

# Set up auto-renewal cron job
echo -e "${YELLOW}Setting up certificate auto-renewal...${NC}"
cat > /etc/cron.d/hms-certbot << EOF
0 0,12 * * * root certbot renew --quiet --deploy-hook "cd $APP_DIR && docker-compose exec -T nginx nginx -s reload"
EOF

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}SSL Certificate Setup Complete!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "Your site is now accessible at: https://$DOMAIN"
echo -e "Certificates will auto-renew via cron."
