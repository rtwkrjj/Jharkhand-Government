# Production Multi-Stage Dockerfile for Jharkhand Government Directory Backend
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Install dependencies first for efficient caching
COPY package*.json ./
RUN npm ci --only=production

# Application image
FROM node:20-alpine

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV PORT=5000

# Copy installed production node_modules from builder
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY package*.json ./
COPY . .

# Create logs directory and ensure appropriate permissions
RUN mkdir -p logs && chown -R node:node /usr/src/app

# Run as non-root user for enhanced security
USER node

EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

CMD ["node", "server.js"]
