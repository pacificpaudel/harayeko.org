# syntax=docker/dockerfile:1

# node-canvas (used by face-api.js for server-side face matching) needs
# native build tools + Cairo/Pango/JPEG/GIF libs at build time, and their
# runtime .so counterparts in the final image. A Debian base (not Alpine)
# keeps this straightforward.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ pkg-config \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl libcairo2 libpango-1.0-0 libjpeg62-turbo libgif7 librsvg2-2 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Placeholder so `next build` (App Router requires a DB-shaped env at
# type-check time for some routes) doesn't need a live database.
ENV DATABASE_URL="mongodb://placeholder:placeholder@localhost:27017/placeholder"
RUN npx prisma generate
RUN npm run setup:models
RUN npm run build
RUN npm prune --omit=dev

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl libcairo2 libpango-1.0-0 libjpeg62-turbo libgif7 librsvg2-2 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/src/generated ./src/generated

RUN mkdir -p public/uploads && chown -R nextjs:nodejs public/uploads
USER nextjs

EXPOSE 3000
# MongoDB has no migration history to "deploy" — `db push` syncs the
# collection/index shape straight from schema.prisma on every boot.
CMD ["sh", "-c", "npx prisma db push --skip-generate && npm run start"]
