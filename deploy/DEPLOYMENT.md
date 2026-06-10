# Production Deployment Guide
## api.lunabrew.uz вЂ” Ubuntu 24.04

---

## 1. Initial Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install essentials
sudo apt install -y curl git unzip ufw fail2ban

# Configure UFW firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status

# Harden SSH вЂ” edit /etc/ssh/sshd_config:
# PermitRootLogin no
# PasswordAuthentication no
sudo systemctl restart ssh
```

---

## 2. Create Deployment User

```bash
sudo adduser deploy
sudo usermod -aG sudo deploy

# Switch to deploy user and set up SSH key
sudo su - deploy
mkdir -p ~/.ssh && chmod 700 ~/.ssh
# Paste your public key:
echo "YOUR_PUBLIC_SSH_KEY" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

---

## 3. Install Node.js 20.x (via nvm)

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc

nvm install 20
nvm use 20
nvm alias default 20

node -v   # should print v20.x.x
npm -v
```

---

## 4. Install PM2

```bash
npm install -g pm2

# Set up PM2 log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 50M
pm2 set pm2-logrotate:retain 7
pm2 set pm2-logrotate:compress true

# Auto-start PM2 on server reboot
pm2 startup
# Copy and run the command printed by pm2 startup
```

---

## 5. Install PostgreSQL 16

```bash
sudo apt install -y postgresql postgresql-contrib

# Start and enable
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql <<'SQL'
CREATE USER cafe_user WITH PASSWORD 'CHANGE_THIS_STRONG_PASSWORD';
CREATE DATABASE cafe_production OWNER cafe_user;
GRANT ALL PRIVILEGES ON DATABASE cafe_production TO cafe_user;
\q
SQL

# Test connection
psql -U cafe_user -d cafe_production -h localhost -c "SELECT version();"
```

---

## 6. Install Redis 7

```bash
sudo apt install -y redis-server

# Configure Redis
sudo nano /etc/redis/redis.conf
# Set the following values:
#   bind 127.0.0.1
#   requirepass CHANGE_THIS_REDIS_PASSWORD
#   maxmemory 256mb
#   maxmemory-policy allkeys-lru
#   save 900 1
#   save 300 10

sudo systemctl restart redis-server
sudo systemctl enable redis-server

# Test connection
redis-cli -a CHANGE_THIS_REDIS_PASSWORD ping
# Expected: PONG
```

---

## 7. Install Nginx

```bash
sudo apt install -y nginx

sudo systemctl start nginx
sudo systemctl enable nginx

# Create nginx proxy params file if not exists
sudo tee /etc/nginx/proxy_params > /dev/null <<'EOF'
proxy_set_header Host $http_host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-Host $host;
proxy_buffering off;
proxy_request_buffering off;
EOF
```

---

## 8. Deploy Application

```bash
# Create deployment directory
sudo mkdir -p /var/www/lunabrew
sudo chown deploy:deploy /var/www/lunabrew
sudo mkdir -p /var/log/pm2
sudo chown deploy:deploy /var/log/pm2

# Clone repository
cd /var/www/lunabrew
git clone git@github.com:YOUR_ORG/lunabrew-api.git current
cd current

# Create production .env file
cp .env.example .env
nano .env
# Fill in all production values (see section below)

# Install production dependencies only
npm ci --omit=dev

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed initial data (first deploy only)
npm run prisma:seed

# Build project
npm run build

# Create uploads directory
mkdir -p uploads

# Start with PM2
cp deploy/ecosystem.config.js .
pm2 start ecosystem.config.js --env production
pm2 save

# Check status
pm2 status
pm2 logs luna-brew-api --lines 50
```

---

## 9. Production .env Values

```env
NODE_ENV=production
PORT=3000

# Database
DATABASE_URL="postgresql://cafe_user:CHANGE_THIS_STRONG_PASSWORD@localhost:5432/cafe_production?schema=public&connection_limit=20&pool_timeout=20"

# JWT вЂ” generate with: openssl rand -base64 64
JWT_ACCESS_SECRET=GENERATE_WITH_OPENSSL_rand_base64_64
JWT_REFRESH_SECRET=GENERATE_WITH_OPENSSL_rand_base64_64
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Security
BCRYPT_SALT_ROUNDS=12

# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=CHANGE_THIS_REDIS_PASSWORD
REDIS_DB=0

# Rate limiting
THROTTLE_TTL=60000
THROTTLE_LIMIT=100

# SMTP / Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@lunabrew.uz
SMTP_PASS=YOUR_APP_PASSWORD
SMTP_FROM='"Luna Brew" <noreply@lunabrew.uz>'
APP_URL=https://api.lunabrew.uz
```

---

## 10. SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Point your domain DNS в†’ server IP before running this

# Copy nginx config (before SSL)
sudo cp /var/www/lunabrew/current/deploy/nginx.conf \
    /etc/nginx/sites-available/lunabrew
sudo ln -sf /etc/nginx/sites-available/lunabrew \
    /etc/nginx/sites-enabled/lunabrew
sudo rm -f /etc/nginx/sites-enabled/default

# Test nginx config
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx

# Obtain SSL certificate
sudo certbot --nginx -d api.lunabrew.uz \
    --email admin@lunabrew.uz \
    --agree-tos \
    --no-eff-email \
    --redirect

# Verify auto-renewal
sudo certbot renew --dry-run

# Check renewal timer
sudo systemctl status certbot.timer
```

---

## 11. Nginx Final Setup

```bash
# After SSL cert obtained, reload final config
sudo nginx -t && sudo systemctl reload nginx

# Verify HTTPS is working
curl -I https://api.lunabrew.uz/api/health
```

---

## 12. Backup Strategy

### Automated Database Backup Script

```bash
sudo nano /usr/local/bin/cafe-backup.sh
```

```bash
#!/bin/bash
# /usr/local/bin/cafe-backup.sh
set -euo pipefail

BACKUP_DIR="/var/backups/lunabrew"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_NAME="cafe_production"
DB_USER="cafe_user"
RETENTION_DAYS=30

mkdir -p "$BACKUP_DIR/database"
mkdir -p "$BACKUP_DIR/uploads"

# Database backup
echo "[$TIMESTAMP] Starting database backup..."
PGPASSWORD="CHANGE_THIS_STRONG_PASSWORD" pg_dump \
    -U "$DB_USER" \
    -h localhost \
    -F c \
    -Z 9 \
    "$DB_NAME" > "$BACKUP_DIR/database/${DB_NAME}_${TIMESTAMP}.dump"

# Uploads backup (incremental)
rsync -av --delete \
    /var/www/lunabrew/current/uploads/ \
    "$BACKUP_DIR/uploads/"

# Remove backups older than retention period
find "$BACKUP_DIR/database" -name "*.dump" -mtime +${RETENTION_DAYS} -delete

echo "[$TIMESTAMP] Backup completed."
echo "  DB: $BACKUP_DIR/database/${DB_NAME}_${TIMESTAMP}.dump"
```

```bash
# Make executable
sudo chmod +x /usr/local/bin/cafe-backup.sh

# Schedule with cron (daily at 2 AM)
echo "0 2 * * * deploy /usr/local/bin/cafe-backup.sh >> /var/log/cafe-backup.log 2>&1" \
    | sudo tee -a /etc/cron.d/cafe-backup

# Test backup
sudo -u deploy /usr/local/bin/cafe-backup.sh
```

### Restore from Backup

```bash
# Restore database from dump
PGPASSWORD="CHANGE_THIS_STRONG_PASSWORD" pg_restore \
    -U cafe_user \
    -h localhost \
    -d cafe_production \
    --clean \
    --if-exists \
    /var/backups/lunabrew/database/cafe_production_TIMESTAMP.dump
```

---

## 13. Zero-Downtime Redeployment

```bash
cd /var/www/lunabrew/current

# Pull latest changes
git pull origin main

# Install any new deps
npm ci --omit=dev

# Generate Prisma client
npx prisma generate

# Run new migrations (safe in production)
npx prisma migrate deploy

# Rebuild
npm run build

# Reload PM2 with zero downtime (rolling restart)
pm2 reload luna-brew-api --update-env

# Verify
pm2 status
curl -sf https://api.lunabrew.uz/api/health | jq .
```

---

## 14. Monitoring & Useful Commands

```bash
# PM2 monitoring dashboard
pm2 monit

# View live logs
pm2 logs luna-brew-api --lines 100

# Nginx logs
sudo tail -f /var/log/nginx/lunabrew-access.log
sudo tail -f /var/log/nginx/lunabrew-error.log

# PostgreSQL active connections
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity WHERE datname='cafe_production';"

# Redis memory usage
redis-cli -a REDIS_PASSWORD info memory | grep used_memory_human

# Check SSL expiry
sudo certbot certificates

# Disk usage
df -h
du -sh /var/www/lunabrew/current/uploads/
du -sh /var/backups/lunabrew/
```

---

## 15. Fail2Ban (Brute Force Protection)

```bash
sudo tee /etc/fail2ban/jail.local > /dev/null <<'EOF'
[DEFAULT]
bantime  = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port    = ssh
logpath = %(sshd_log)s

[nginx-limit-req]
enabled  = true
port     = http,https
logpath  = /var/log/nginx/lunabrew-error.log
maxretry = 10
EOF

sudo systemctl restart fail2ban
sudo fail2ban-client status
```

