# Multi-stage build untuk optimasi performa maksimal
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies dengan optimasi
RUN npm ci --only=production --silent

# Copy source code
COPY . .

# Build aplikasi
RUN npm run build

# Production stage dengan Caddy
FROM caddy:2.7-alpine

# Install Node.js untuk SSR jika diperlukan (opsional)
RUN apk add --no-cache nodejs npm

# Copy built files dari builder stage
COPY --from=builder /app/dist /srv

# Copy Caddyfile
COPY Caddyfile /etc/caddy/Caddyfile

# Set proper permissions
RUN chown -R caddy:caddy /srv

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/ || exit 1

# Start Caddy
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
