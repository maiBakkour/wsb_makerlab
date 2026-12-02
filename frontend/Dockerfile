# Production image for a SvelteKit app using @sveltejs/adapter-node.
# Multi-stage: build deps never reach the runtime image.
#
# PUBLIC_API_URL is read via $env/dynamic/public (see src/lib/api.ts), so it is
# a normal runtime env var (set in compose/.env per environment), NOT baked in
# at build time, and no --build-arg is needed here.

FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . ./
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    BODY_SIZE_LIMIT=10M
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null 2>&1 || exit 1
CMD ["node", "build"]
