# syntax=docker/dockerfile:1.6

# deps
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
# cache npm để lần sau không tải lại toàn bộ
RUN --mount=type=cache,target=/root/.npm npm ci

# builder
FROM node:22-alpine AS builder
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# cache build Next để tăng tốc các lần sau
RUN --mount=type=cache,target=/app/.next/cache npm run build

# runner
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
RUN apk add --no-cache libc6-compat
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

EXPOSE 3000
CMD ["node", "server.js"]
