# =============================================================================
# Front-end Dockerfile — MULTI-STAGE build (the classic example)
# Stage 1 "build": uses the heavy Node image to COMPILE React into static files
# Stage 2 "serve":  uses a tiny nginx image to SERVE those static files
# Result: the final image contains NO Node, NO source, NO node_modules —
#         only compiled HTML/CSS/JS + nginx. Often ~40 MB vs ~1 GB.
# =============================================================================

# ---- Stage 1: build ---------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY public ./public
COPY src ./src
RUN npm run build          # produces /app/build with static assets

# ---- Stage 2: serve ---------------------------------------------------------
FROM nginx:1.27-alpine AS serve
# Replace the default nginx config with ours (static + /api proxy)
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Copy ONLY the compiled output from the build stage
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
