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

# ================================
# Copy standalone output
# ================================
COPY --from=builder /app/.next/standalone ./

# ================================
# Copy static + server build to temporary folder
# ================================
COPY --from=builder /app/.next/static /tmp/static
COPY --from=builder /app/.next/server /tmp/server

# public
COPY --from=builder /app/public ./public

# ================================
# Create mount points for shared volumes
# ================================
RUN mkdir -p .next/static
RUN mkdir -p .next/server

EXPOSE 3000

# ================================
# Final CMD: copy static + server if empty, then start server
# ================================
CMD ["sh", "-c", "\
  # Copy static only when empty\n\
  if [ -z \"$(ls -A /app/.next/static 2>/dev/null)\" ]; then \
    cp -r /tmp/static/* /app/.next/static; \
  fi; \
  \
  # Copy server only when empty\n\
  if [ -z \"$(ls -A /app/.next/server 2>/dev/null)\" ]; then \
    cp -r /tmp/server/* /app/.next/server; \
  fi; \
  \
  node server.js \
"]
