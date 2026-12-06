# syntax=docker/dockerfile:1.7
#
# Proxmox UI | Multi-stage image
#   deps       -> Full dependencies (build + runtime)
#   build      -> Frontend build with Vite
#   prod-deps  -> Runtime dependencies only
#   dev        -> Reloading API + Vite server (docker compose --profile dev)
#   prod       -> Node serving dist/, the API, exporter, and console
#
# Build the production image: docker build --target prod -t proxmox-ui .

ARG NODE_VERSION=22-alpine

# --- dependencies -----------------------------------------------------------
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
# `npm ci` necesita lockfile; en el primer arranque todavia no existe.
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# --- build ------------------------------------------------------------------
FROM node:${NODE_VERSION} AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# --- production dependencies ------------------------------------------------
FROM node:${NODE_VERSION} AS prod-deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
    && npm cache clean --force

# --- development ------------------------------------------------------------
FROM node:${NODE_VERSION} AS dev
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 5173 8080
CMD ["npm", "run", "dev"]

# --- production -------------------------------------------------------------
FROM node:${NODE_VERSION} AS prod
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0 \
    DATA_DIR=/data \
    HEALTHCHECK_URL=http://127.0.0.1:8080/api/health

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY server ./server

# Keep the script catalog and execution history in a volume, not in the image.
RUN mkdir -p /data && chown -R node:node /data /app

USER node
EXPOSE 8080

# `wget` accepts self-signed certificates when the panel uses its own TLS cert.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-check-certificate --spider -q "$HEALTHCHECK_URL" || exit 1

CMD ["node", "server/src/index.js"]
