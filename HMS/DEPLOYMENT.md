# HMS - Deployment Guide

## Enterprise Hospital Management System

This guide covers deploying HMS to an Ubuntu Linux server using Docker and GitHub Actions for CI/CD.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [Server Setup](#server-setup)
4. [Manual Deployment](#manual-deployment)
5. [CI/CD with GitHub Actions](#cicd-with-github-actions)
6. [SSL Configuration](#ssl-configuration)
7. [Backup & Recovery](#backup--recovery)
8. [Monitoring & Maintenance](#monitoring--maintenance)
9. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Ubuntu Server (VM)                       │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────┐    ┌─────────────────────────────────────────┐ │
│  │  Nginx  │───▶│              Docker Network             │ │
│  │ :80/:443│    │  ┌─────────┐  ┌───────┐  ┌──────────┐  │ │
│  └─────────┘    │  │  Django │  │ Redis │  │ PostgreSQL│  │ │
│                 │  │  :8000  │  │ :6379 │  │   :5432  │  │ │
│                 │  └─────────┘  └───────┘  └──────────┘  │ │
│                 └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Components

| Service | Description | Port |
|---------|-------------|------|
| **Nginx** | Reverse proxy, SSL termination, static files | 80, 443 |
| **Django** | HMS application (Gunicorn) | 8000 (internal) |
| **PostgreSQL** | Primary database | 5432 (internal) |
| **Redis** | Cache and WebSocket channel layer | 6379 (internal) |

---

## Prerequisites

### Server Requirements

- **OS**: Ubuntu 22.04 LTS or later
- **CPU**: 2+ cores
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 40GB+ SSD
- **Network**: Public IP with ports 80 and 443 open

### Local Requirements

- Git
- SSH access to server
- GitHub account (for CI/CD)

---

## Server Setup

### 1. Initial Server Configuration

SSH into your server and run the setup script:

```bash
# Download and run setup script
curl -fsSL https://raw.githubusercontent.com/YOUR_REPO/HMS/main/scripts/setup-server.sh | sudo bash
```

Or manually:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo apt install -y docker-compose-plugin

# Create application directory
sudo mkdir -p /opt/hms
sudo chown $USER:$USER /opt/hms
```

### 2. Clone Repository

```bash
cd /opt/hms
git clone https://github.com/YOUR_REPO/HMS.git .
```

### 3. Configure Environment

```bash
# Copy example environment file
cp .env.production.example .env

# Edit with your values
nano .env
```

**Required Environment Variables:**

```env
# REQUIRED - Generate with: python -c "import secrets; print(secrets.token_urlsafe(50))"
SECRET_KEY=your-super-secret-key

# REQUIRED - Your domain
ALLOWED_HOSTS=yourdomain.com
CSRF_TRUSTED_ORIGINS=https://yourdomain.com

# REQUIRED - Database password
POSTGRES_PASSWORD=your-strong-password

# Optional - Initial admin user
DJANGO_SUPERUSER_EMAIL=admin@yourdomain.com
DJANGO_SUPERUSER_PASSWORD=secure-password
```

---

## Manual Deployment

### Start Services

```bash
cd /opt/hms

# Pull and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Check status
docker-compose ps
```

### Verify Deployment

```bash
# Health check
curl http://localhost/health/

# Check all services
docker-compose ps
```

### Stop Services

```bash
docker-compose down
```

---

## CI/CD with GitHub Actions

### Setup Steps

1. **Push code to GitHub**

2. **Configure GitHub Secrets**

   Go to: Repository → Settings → Secrets and variables → Actions

   Add these secrets:

   | Secret | Description |
   |--------|-------------|
   | `SSH_PRIVATE_KEY` | SSH private key for server access |
   | `SERVER_HOST` | Server IP or hostname |
   | `SERVER_USER` | SSH username (e.g., `hms` or `ubuntu`) |

3. **Configure Environment Variables**

   Go to: Repository → Settings → Environments → Create "production"

   Add variable:
   - `PRODUCTION_URL`: Your production URL (e.g., `https://hms.example.com`)

### How It Works

The CI/CD pipeline is split into automated testing and manual deployment to provide better control over production releases.

#### 1. Automated Testing (On Push)
Whenever code is pushed to any branch (`main`, `master`, or `develop`), the pipeline automatically:
- Runs code linting and formatting checks.
- Performs security scans (Safety, Bandit).
- Checks database migrations.
- Runs the test suite.

#### 2. Manual Deployment (On Demand)
Deployment to the production server is NOT automatic. It must be triggered manually:

**Steps to deploy:**
1. Navigate to your GitHub repository.
2. Click on the **Actions** tab.
3. Select **HMS CI/CD Pipeline** from the sidebar.
4. Click the **Run workflow** dropdown.
5. Select the branch to deploy (must be `main` or `master`).
6. Click **Run workflow**.

When triggered, this manual process:
- Re-runs tests for safety.
- Builds a production-ready Docker image.
- Pushes the image to GitHub Container Registry (GHCR).
- Connects to the server via SSH to pull the new image and restart services.
- Performs a health check and verifies the deployment.

### Automatic Rollback
If the manual deployment process fails at any stage (build, push, or server restart), the system will automatically attempt to rollback to the previous stable state to ensure uptime.

### SSH Key Setup

```bash
# On your local machine, generate SSH key
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/hms_deploy

# Copy public key to server
ssh-copy-id -i ~/.ssh/hms_deploy.pub user@your-server

# Add private key content to GitHub Secrets as SSH_PRIVATE_KEY
cat ~/.ssh/hms_deploy
```

---

## SSL Configuration

### Using Let's Encrypt

```bash
cd /opt/hms
sudo ./scripts/ssl-setup.sh yourdomain.com admin@yourdomain.com
```

This will:
1. Obtain SSL certificate from Let's Encrypt
2. Configure Nginx for HTTPS
3. Set up auto-renewal via cron

### Manual SSL Setup

1. Place certificates in `/opt/hms/nginx/ssl/`:
   - `fullchain.pem`
   - `privkey.pem`

2. Uncomment SSL configuration in `nginx/conf.d/hms.conf`

3. Restart Nginx:
   ```bash
   docker-compose restart nginx
   ```

---

## Backup & Recovery

### Automated Backups

```bash
# Run backup
sudo ./scripts/backup.sh

# Set up daily backup via cron
echo "0 2 * * * /opt/hms/scripts/backup.sh" | sudo crontab -
```

### Manual Backup

```bash
# Database backup
docker-compose exec db pg_dump -U hms_user hms_db > backup.sql

# Media files backup
docker cp hms-web:/app/media ./media_backup
```

### Restore Database

```bash
# Stop web container
docker-compose stop web

# Restore database
docker-compose exec -T db psql -U hms_user hms_db < backup.sql

# Start web container
docker-compose start web
```

---

## Monitoring & Maintenance

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f web
docker-compose logs -f db
docker-compose logs -f nginx
```

### Check Resource Usage

```bash
# Container stats
docker stats

# Disk usage
docker system df
```

### Update Application

```bash
cd /opt/hms

# Pull latest changes
git pull

# Rebuild and restart
docker-compose up -d --build

# Or use deploy script
./scripts/deploy.sh
```

### Cleanup

```bash
# Remove unused images
docker image prune -af

# Remove unused volumes (CAUTION: may delete data)
docker volume prune -f
```

---

## Troubleshooting

### Common Issues

#### Container won't start

```bash
# Check logs
docker-compose logs web

# Check if ports are in use
sudo lsof -i :80
sudo lsof -i :443
```

#### Database connection failed

```bash
# Check database container
docker-compose logs db

# Test connection
docker-compose exec db pg_isready -U hms_user
```

#### Static files not loading

```bash
# Collect static files manually
docker-compose exec web python manage.py collectstatic --noinput
```

#### Permission denied

```bash
# Fix volume permissions
sudo chown -R 1001:1001 /opt/hms/media
sudo chown -R 1001:1001 /opt/hms/staticfiles
```

### Health Check Endpoints

| Endpoint | Purpose |
|----------|---------|
| `/health/` | Basic health check |
| `/health/ready/` | Readiness probe (checks DB & cache) |
| `/health/live/` | Liveness probe |

### Emergency Recovery

```bash
# Complete reset (CAUTION: destroys data)
docker-compose down -v
docker-compose up -d

# Restore from backup
docker-compose exec -T db psql -U hms_user hms_db < /opt/hms-backups/latest.sql
```

---

## Support

For issues or questions:
- Check logs: `docker-compose logs -f`
- Review this guide
- Open a GitHub issue

---

## Security Checklist

- [ ] Strong `SECRET_KEY` generated
- [ ] Strong database password set
- [ ] SSL certificate configured
- [ ] Firewall enabled (UFW)
- [ ] Fail2ban configured
- [ ] Regular backups scheduled
- [ ] Environment file secured (`chmod 600 .env`)
