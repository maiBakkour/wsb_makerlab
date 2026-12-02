# Production image for the Maker Lab API. No build step, plain Node source.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY src ./src
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health >/dev/null 2>&1 || exit 1
# The schema applies itself on start; the seed only adds what is missing.
CMD ["sh", "-c", "node src/db/seed.js && node src/server.js"]
