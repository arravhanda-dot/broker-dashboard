# Stage 1: build the React client
FROM node:20-alpine AS client-build
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: runtime — Debian-based so better-sqlite3's prebuilt glibc binary
# installs without needing a C++ toolchain in the image.
FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY server/package.json server/package-lock.json ./server/
RUN npm ci --omit=dev --prefix server

COPY server/src ./server/src
COPY --from=client-build /app/client/dist ./client/dist

ENV PORT=4000
ENV DATA_DIR=/var/data
EXPOSE 4000
CMD ["node", "server/src/index.js"]
