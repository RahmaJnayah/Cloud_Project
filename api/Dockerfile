# =============================================================================
# API Dockerfile — MULTI-STAGE build
# Stage 1 "deps": install node_modules (needs npm)
# Stage 2 "runtime": copy ONLY what is needed to run -> smaller, safer image
# =============================================================================

# ---- Stage 1: dependencies --------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
# Copy only the manifest first. Docker caches this layer, so npm install is
# re-run ONLY when dependencies change, not on every source edit.
COPY package.json ./
RUN npm install --omit=dev

# ---- Stage 2: runtime -------------------------------------------------------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY server.js ./
COPY package.json ./
USER node
EXPOSE 5000
CMD ["node", "server.js"]
