# 🚀 Руководство по деплойменту Vortex Messenger

## 📋 Содержание

1. [Подготовка к деплойменту](#подготовка)
2. [Локальный деплоймент](#локальный)
3. [Production деплоймент](#production)
4. [Docker деплоймент](#docker)
5. [Cloud деплоймент](#cloud)
6. [Мониторинг](#мониторинг)

---

## 🎯 Подготовка к деплойменту

### ✅ Чек-лист перед деплойментом

#### Безопасность:
- [ ] Изменить JWT_SECRET в production
- [ ] Изменить ENCRYPTION_KEY в production
- [ ] Настроить CORS для production домена
- [ ] Включить HTTPS
- [ ] Настроить rate limiting
- [ ] Добавить CSRF токены
- [ ] Реализовать sanitization (XSS)
- [ ] Настроить firewall

#### Производительность:
- [ ] Минифицировать JS/CSS
- [ ] Оптимизировать изображения
- [ ] Настроить кэширование
- [ ] Включить gzip/brotli
- [ ] Настроить CDN
- [ ] Оптимизировать SQL запросы

#### Мониторинг:
- [ ] Настроить логирование
- [ ] Добавить error tracking (Sentry)
- [ ] Настроить метрики (Prometheus)
- [ ] Добавить health checks
- [ ] Настроить алерты

#### Тестирование:
- [ ] Запустить unit тесты
- [ ] Запустить E2E тесты
- [ ] Провести load testing
- [ ] Проверить на уязвимости
- [ ] Протестировать на разных ОС

---

## 💻 Локальный деплоймент

### 1. Установка зависимостей

```bash
npm install --production
```

### 2. Настройка переменных окружения

Создайте `.env.production`:

```env
# Server
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Security
JWT_SECRET=your_super_secure_jwt_secret_min_32_chars
JWT_EXPIRE=7d
ENCRYPTION_KEY=your_32_character_encryption_key_here

# Database
DB_PATH=./vortex.db

# CORS
CORS_ORIGIN=https://yourdomain.com

# Rate Limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/app.log
```

### 3. Сборка приложения

```bash
# Минификация JS/CSS
npm run build

# Создание Electron дистрибутива
npm run dist
```

### 4. Запуск

```bash
# Backend
npm run server:prod

# Electron
npm start
```

---

## 🌐 Production деплоймент

### Вариант 1: VPS (Ubuntu/Debian)

#### 1. Подготовка сервера

```bash
# Обновление системы
sudo apt update && sudo apt upgrade -y

# Установка Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Установка PM2
sudo npm install -g pm2

# Установка Nginx
sudo apt install -y nginx

# Установка certbot (SSL)
sudo apt install -y certbot python3-certbot-nginx
```

#### 2. Клонирование проекта

```bash
cd /var/www
sudo git clone https://github.com/yourusername/vortex.git
cd vortex
sudo npm install --production
```

#### 3. Настройка PM2

Создайте `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'vortex-server',
    script: './server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_memory_restart: '1G'
  }]
};
```

Запуск:

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### 4. Настройка Nginx

Создайте `/etc/nginx/sites-available/vortex`:

```nginx
upstream vortex_backend {
    server 127.0.0.1:3000;
    keepalive 64;
}

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL certificates (после certbot)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # SSL настройки
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000" always;
    
    # Gzip
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json;
    
    # Static files
    location /static/ {
        alias /var/www/vortex/public/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # WebSocket
    location /socket.io/ {
        proxy_pass http://vortex_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400;
    }
    
    # API
    location /api/ {
        proxy_pass http://vortex_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Rate limiting
        limit_req zone=api burst=20 nodelay;
    }
    
    # Root
    location / {
        proxy_pass http://vortex_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Rate limiting zone
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
```

Активация:

```bash
sudo ln -s /etc/nginx/sites-available/vortex /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 5. SSL сертификат

```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

#### 6. Firewall

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

---

## 🐳 Docker деплоймент

### 1. Dockerfile

Создайте `Dockerfile`:

```dockerfile
FROM node:18-alpine

# Рабочая директория
WORKDIR /app

# Копирование package.json
COPY package*.json ./

# Установка зависимостей
RUN npm ci --only=production

# Копирование кода
COPY . .

# Создание директорий
RUN mkdir -p logs data

# Порт
EXPOSE 3000

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Запуск
CMD ["node", "server.js"]
```

### 2. docker-compose.yml

```yaml
version: '3.8'

services:
  vortex-server:
    build: .
    container_name: vortex-server
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - JWT_SECRET=${JWT_SECRET}
      - ENCRYPTION_KEY=${ENCRYPTION_KEY}
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    networks:
      - vortex-network
    depends_on:
      - redis
    healthcheck:
      test: ["CMD", "node", "healthcheck.js"]
      interval: 30s
      timeout: 3s
      retries: 3

  redis:
    image: redis:7-alpine
    container_name: vortex-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    networks:
      - vortex-network

  nginx:
    image: nginx:alpine
    container_name: vortex-nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    networks:
      - vortex-network
    depends_on:
      - vortex-server

volumes:
  redis-data:

networks:
  vortex-network:
    driver: bridge
```

### 3. Запуск

```bash
# Сборка
docker-compose build

# Запуск
docker-compose up -d

# Логи
docker-compose logs -f

# Остановка
docker-compose down
```

---

## ☁️ Cloud деплоймент

### AWS (Amazon Web Services)

#### 1. EC2 Instance

```bash
# Создание EC2 instance (t3.medium)
# Ubuntu 22.04 LTS
# Security Group: 22, 80, 443

# SSH подключение
ssh -i your-key.pem ubuntu@your-ec2-ip

# Следуйте инструкциям VPS деплоймента
```

#### 2. RDS (Database)

```bash
# Создание RDS PostgreSQL instance
# (опционально, для масштабирования)

# Обновите .env:
DATABASE_URL=postgresql://user:pass@rds-endpoint:5432/vortex
```

#### 3. S3 (File Storage)

```bash
# Создание S3 bucket для файлов

# Установка AWS SDK
npm install aws-sdk

# Обновите .env:
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_S3_BUCKET=vortex-files
AWS_REGION=us-east-1
```

#### 4. CloudFront (CDN)

```bash
# Создание CloudFront distribution
# Origin: S3 bucket
# Настройка кэширования
```

#### 5. Route 53 (DNS)

```bash
# Создание hosted zone
# Добавление A record → EC2 IP
# Добавление CNAME → CloudFront
```

### Heroku

```bash
# Установка Heroku CLI
npm install -g heroku

# Логин
heroku login

# Создание приложения
heroku create vortex-messenger

# Добавление buildpack
heroku buildpacks:add heroku/nodejs

# Настройка переменных
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your_secret
heroku config:set ENCRYPTION_KEY=your_key

# Деплой
git push heroku main

# Логи
heroku logs --tail
```

### DigitalOcean

```bash
# Создание Droplet (Ubuntu 22.04)
# 2GB RAM, 1 vCPU

# SSH подключение
ssh root@your-droplet-ip

# Следуйте инструкциям VPS деплоймента
```

---

## 📊 Мониторинг

### 1. PM2 Monitoring

```bash
# Установка PM2 Plus
pm2 install pm2-server-monit

# Регистрация
pm2 link your-secret-key your-public-key

# Dashboard: https://app.pm2.io
```

### 2. Prometheus + Grafana

```bash
# docker-compose.yml
prometheus:
  image: prom/prometheus
  volumes:
    - ./prometheus.yml:/etc/prometheus/prometheus.yml
  ports:
    - "9090:9090"

grafana:
  image: grafana/grafana
  ports:
    - "3001:3000"
  environment:
    - GF_SECURITY_ADMIN_PASSWORD=admin
```

### 3. Sentry (Error Tracking)

```bash
# Установка
npm install @sentry/node

# server.js
const Sentry = require('@sentry/node');
Sentry.init({ dsn: 'your-sentry-dsn' });
```

### 4. Логирование

```bash
# Установка Winston
npm install winston

# logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

module.exports = logger;
```

---

## 🔒 Безопасность

### 1. Обновление зависимостей

```bash
# Проверка уязвимостей
npm audit

# Исправление
npm audit fix

# Обновление
npm update
```

### 2. Secrets Management

```bash
# Использование AWS Secrets Manager
npm install aws-sdk

# Или HashiCorp Vault
npm install node-vault
```

### 3. Backup

```bash
# Backup базы данных
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
sqlite3 vortex.db ".backup /backups/vortex_$DATE.db"

# Cron job (ежедневно в 2:00)
0 2 * * * /path/to/backup.sh
```

---

## ✅ Чек-лист деплоймента

### Перед деплойментом:
- [ ] Все тесты пройдены
- [ ] Code review завершен
- [ ] Документация обновлена
- [ ] Changelog обновлен
- [ ] Версия обновлена

### Во время деплоймента:
- [ ] Backup базы данных
- [ ] Остановка старой версии
- [ ] Деплой новой версии
- [ ] Миграция базы данных
- [ ] Запуск новой версии

### После деплоймента:
- [ ] Проверка health checks
- [ ] Проверка логов
- [ ] Smoke testing
- [ ] Мониторинг метрик
- [ ] Уведомление команды

---

## 🚨 Rollback план

### Если что-то пошло не так:

```bash
# PM2
pm2 reload ecosystem.config.js --update-env

# Docker
docker-compose down
docker-compose up -d --build

# Git
git revert HEAD
git push origin main

# Database
sqlite3 vortex.db < backup.sql
```

---

## 📞 Поддержка

### Проблемы с деплойментом?

1. Проверьте логи: `pm2 logs` или `docker-compose logs`
2. Проверьте health check: `curl http://localhost:3000/health`
3. Проверьте переменные окружения
4. Проверьте firewall и порты
5. Создайте Issue в репозитории

---

**Версия:** 1.2.0  
**Обновлено:** 2024  
**Статус:** ✅ Готово к production

**Сделано с 💜 для плавного общения**
