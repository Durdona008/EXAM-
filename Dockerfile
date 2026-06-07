# ─── Stage 1: Install dependencies ───────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app

# Install only production deps separately for layer caching
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# ─── Stage 2: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

# ─── Stage 3: Production image ────────────────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

# Security: run as non-root
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001

# Copy production dependencies
COPY --from=deps    --chown=nestjs:nodejs /app/node_modules       ./node_modules

# Copy compiled output
COPY --from=builder --chown=nestjs:nodejs /app/dist               ./dist

# Copy Prisma schema + generated client
COPY --from=builder --chown=nestjs:nodejs /app/prisma             ./prisma
COPY --from=builder --chown=nestjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma

# Copy package.json (needed for Prisma CLI at runtime)
COPY --chown=nestjs:nodejs package*.json ./

# Create uploads directory (volume-mounted in production)
RUN mkdir -p uploads && chown nestjs:nodejs uploads

USER nestjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health 2>/dev/null || exit 1

CMD ["node", "dist/main"]
