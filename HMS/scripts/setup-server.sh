#!/bin/bash
# ============================================
# HMS - Ubuntu Server Initial Setup Script
# Run this on a fresh Ubuntu 22.04+ server
# ============================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}HMS - Server Setup Script${NC}"
echo -e "${GREEN}============================================${NC}"

# Check if running as root or with sudo
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}Please run this script with sudo${NC}"
    exit 1
fi

# Update system packages
echo -e "${YELLOW}Updating system packages...${NC}"
apt-get update
apt-get upgrade -y

# Install required packages
echo -e "${YELLOW}Installing required packages...${NC}"
apt-get install -y \
    apt-transport-https \
    ca-certificates \
    curl \
    gnupg \
    lsb-release \
    software-properties-common \
    git \
    ufw \
    fail2ban \
    htop \
    ncdu \
    unzip

# Install Docker
echo -e "${YELLOW}Installing Docker...${NC}"
if ! command -v docker &> /dev/null; then
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    systemctl enable docker
    systemctl start docker
    echo -e "${GREEN}Docker installed successfully${NC}"
else
    echo -e "${GREEN}Docker is already installed${NC}"
fi

# Install Docker Compose (standalone version as backup)
echo -e "${YELLOW}Installing Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    DOCKER_COMPOSE_VERSION=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep -oP '"tag_name": "\K(.*)(?=")')
    curl -L "https://github.com/docker/compose/releases/download/${DOCKER_COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    echo -e "${GREEN}Docker Compose installed successfully${NC}"
else
    echo -e "${GREEN}Docker Compose is already installed${NC}"
fi

# Create hms user (if not exists)
echo -e "${YELLOW}Creating hms user...${NC}"
if ! id "hms" &>/dev/null; then
    useradd -m -s /bin/bash -G docker hms
    echo -e "${GREEN}User 'hms' created and added to docker group${NC}"
else
    usermod -aG docker hms
    echo -e "${GREEN}User 'hms' already exists, added to docker group${NC}"
fi

# Create application directory
echo -e "${YELLOW}Creating application directory...${NC}"
mkdir -p /opt/hms
mkdir -p /opt/hms-backups
chown -R hms:hms /opt/hms
chown -R hms:hms /opt/hms-backups

# Configure firewall
echo -e "${YELLOW}Configuring firewall...${NC}"
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow http
ufw allow https
ufw --force enable
echo -e "${GREEN}Firewall configured${NC}"

# Configure fail2ban
echo -e "${YELLOW}Configuring fail2ban...${NC}"
cat > /etc/fail2ban/jail.local << 'EOF'
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
EOF
systemctl enable fail2ban
systemctl restart fail2ban
echo -e "${GREEN}Fail2ban configured${NC}"

# Configure Docker log rotation
echo -e "${YELLOW}Configuring Docker log rotation...${NC}"
cat > /etc/docker/daemon.json << 'EOF'
{
    "log-driver": "json-file",
    "log-opts": {
        "max-size": "10m",
        "max-file": "3"
    }
}
EOF
systemctl restart docker
echo -e "${GREEN}Docker log rotation configured${NC}"

# Set up automatic security updates
echo -e "${YELLOW}Configuring automatic security updates...${NC}"
apt-get install -y unattended-upgrades
dpkg-reconfigure -plow unattended-upgrades

# Print summary
echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}Server setup completed successfully!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "Next steps:"
echo -e "  1. Clone your HMS repository to /opt/hms"
echo -e "  2. Copy .env.production.example to .env and configure it"
echo -e "  3. Run: cd /opt/hms && ./scripts/deploy.sh"
echo ""
echo -e "Security notes:"
echo -e "  - SSH is allowed through firewall"
echo -e "  - HTTP (80) and HTTPS (443) are open"
echo -e "  - Fail2ban is protecting SSH"
echo -e "  - Consider setting up SSL certificates with Let's Encrypt"
echo ""
echo -e "To set up SSL with Let's Encrypt:"
echo -e "  apt-get install -y certbot"
echo -e "  certbot certonly --standalone -d yourdomain.com"
echo -e "  Then update nginx/conf.d/hms.conf to use the certificates"
