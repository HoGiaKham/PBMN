# syntax=docker/dockerfile:1.6

# deps
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# builder
FROM node:22-alpine AS builder
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# runner
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
RUN apk add --no-cache libc6-compat

# standalone app
COPY --from=builder /app/.next/standalone ./

# static files → copy vào /tmp/static
COPY --from=builder /app/.next/static /tmp/static

# public files
COPY --from=builder /app/public ./public

# prepare mount point for shared static
RUN mkdir -p .next/static

EXPOSE 3000

# only one CMD — copy static into mounted volume then start server
CMD ["sh", "-c", "cp -r /tmp/static/* /app/.next/static 2>/dev/null || true && node server.js"]
