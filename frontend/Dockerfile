# syntax=docker/dockerfile:1.6

########################
# 1. Deps layer
########################
FROM node:22-alpine AS deps
WORKDIR /app

# Copy lockfiles để build reproducible
COPY package.json package-lock.json ./

# Install dependencies ở chế độ sạch
RUN npm ci --omit=dev


########################
# 2. Builder layer
########################
FROM node:22-alpine AS builder
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

# Copy node_modules từ deps
COPY --from=deps /app/node_modules ./node_modules

# Copy toàn bộ source
COPY . .

# **Xóa .next cũ (tránh lỗi Server Actions mismatch)**
RUN rm -rf .next

# Build Next.js (standalone)
RUN npm run build


########################
# 3. Runner → production image
########################
FROM node:22-alpine AS runner
WORKDIR /app

# ENV cho runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# Tương thích với một số gói native
RUN apk add --no-cache libc6-compat

# Copy standalone output
COPY --from=builder /app/.next/standalone ./

# Copy static assets đúng vị trí (VERY IMPORTANT)
COPY --from=builder /app/.next/static ./.next/static

# Copy public assets
COPY --from=builder /app/public ./public

# Expose http port
EXPOSE 3000

# Healthcheck (cho Load Balancer / K8S / Docker swarm)
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:3000/ || exit 1

# Start server
CMD ["node", "server.js"]
