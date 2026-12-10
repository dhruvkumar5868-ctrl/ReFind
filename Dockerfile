FROM node:22-alpine AS base
WORKDIR /app

# Install dependencies cleanly
COPY package.json package-lock.json* bun.lock* ./
RUN npm install --no-audit --no-fund

# Copy source and build Vite frontend
COPY . .
RUN npm run build

# Cloud Run injects PORT (default 8080)
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

CMD ["npx", "tsx", "server.ts"]
