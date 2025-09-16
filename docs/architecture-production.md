# 🚀 Quản lý dịch vụ Production

Tài liệu này mô tả các service trong hệ thống CRM Omnichannel khi chạy ở môi trường production, cách khởi động, quản lý và giám sát.

---

## 1. Thành phần chính

### 🖥 Frontend – Next.js
- Image: `tthanhnhan1512/socialflow-frontend:latest`
- Port trong container: `3000`
- **Không publish ra host** → chỉ cho Caddy truy cập.
- Mount:
  - Config qua biến môi trường (`BASE_URL`, `API_BASE_URL`, …)

### 🔧 Backend – NestJS
- Image: `tthanhnhan1512/socialflow-backend:latest`
- Port trong container: `3001`
- **Không publish ra host** → chỉ cho Caddy truy cập.
- Env file: `.env`
- Mount:
  - Volume `uploads-data:/app/uploads` để lưu file tạm.

### 🛢 Database – MySQL
- Image: `mysql:8.4`
- Port: `3306` (publish **chỉ localhost**: `127.0.0.1:3306:3306`)
- Volume: `mysql-data:/var/lib/mysql`
- Env:
  - `MYSQL_ROOT_PASSWORD`
  - `MYSQL_DATABASE`

### ⚡ Cache – Redis
- Image: `redis:7-alpine`
- Port: `6379` (publish **chỉ localhost**: `127.0.0.1:6379:6379`)
- Volume: `redis-data:/data`
- Config:
  - `--appendonly yes` để bật persistence.

### 📦 Object Storage – MinIO
- Image: `quay.io/minio/minio:latest`
- Port: `9000` (S3 API), `9001` (console)
- Volumes:
  - `minio-data:/data`
  - `minio-config:/root/.minio`
- Env:
  - `MINIO_ROOT_USER`
  - `MINIO_ROOT_PASSWORD`
  - `MINIO_SERVER_URL=https://storage.example.com`
- Khởi tạo bucket với `mc`.

### 🌐 Reverse Proxy – Caddy
- Image: `caddy:2`
- Ports:
  - `80:80`
  - `443:443`
- Mount:
  - `./Caddyfile:/etc/caddy/Caddyfile:ro`
  - `./caddy-logs:/var/log/caddy`
  - `caddy-data:/data`
  - `caddy-config:/config`

Caddy chịu trách nhiệm:
- SSL (Let’s Encrypt auto).
- Route:
  - `https://example.com` → frontend
  - `https://example.com/api/*` → backend
  - `https://storage.example.com` → MinIO

---

## 2. Monitoring Stack

### 📊 Prometheus
- Image: `prom/prometheus:latest`
- Port: `9090` (publish local only)
- Volume: `prometheus_data:/prometheus`
- Config: `prometheus.yml`, `alert.rules.yml`

### 📈 Grafana
- Image: `grafana/grafana:latest`
- Port: `3000:3000` (có thể để local only, hoặc proxy qua Caddy với subdomain `grafana.example.com`)
- Volume: `grafana_data:/var/lib/grafana`
- Env: `GF_SECURITY_ADMIN_USER`, `GF_SECURITY_ADMIN_PASSWORD`

### 📡 Node Exporter
- Image: `prom/node-exporter:latest`
- Thu thập metrics hệ thống (CPU, RAM, disk).
- Mount `/proc`, `/sys`, `/etc/hostname`.

### 📦 cAdvisor
- Image: `gcr.io/cadvisor/cadvisor:latest`
- Thu thập metrics Docker container.

### 🌐 Blackbox Exporter
- Image: `prom/blackbox-exporter:latest`
- Dùng để probe HTTP, TCP, ICMP.

### 🚨 Alertmanager
- Image: `prom/alertmanager:latest`
- Port: `9093` (local only)
- Volume: `alertmanager_data:/alertmanager`
- Config: `alertmanager.yml`

### 📑 Loki + Promtail
- Loki: log aggregation (`3100:3100`, local only).
- Promtail: ship log từ container, Caddy, Docker → Loki.
- Volume: `loki_data:/loki`.

---

## 3. Khởi động & Quản lý

### Khởi động
```bash
# App stack
docker compose -f docker-compose.myapp.yml up -d

# MinIO
docker compose -f docker-compose.minio.yml up -d

# Monitoring
docker compose -f docker-compose.monitoring.yml up -d
