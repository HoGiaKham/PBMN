# --- deps
FROM node:22.14.0-alpine AS deps
WORKDIR /app

RUN npm install -g npm@11.6.0

COPY package*.json ./
RUN node -v && npm -v && npm i

# --- build
FROM node:22.14.0-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
RUN npm run build

# --- prod-deps
FROM node:22.14.0-alpine AS prod-deps
WORKDIR /app
COPY package*.json ./
COPY --from=deps /app/node_modules ./node_modules
RUN npm prune --omit=dev

# --- runner
FROM node:22.14.0-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package*.json ./

EXPOSE 3001
CMD ["node", "dist/src/main.js"]
