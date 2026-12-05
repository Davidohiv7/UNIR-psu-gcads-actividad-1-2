# syntax=docker/dockerfile:1
#
# Imagen multi-stage de TaskFlow (hito 9).
#   deps     → dependencias instaladas con pnpm y cliente de Prisma generado
#   migrator → código fuente completo: aplica migraciones y carga el seed (servicio `migrate`)
#   builder  → `next build` con salida standalone
#   runner   → imagen final mínima: solo el servidor standalone (servicio `app`)
#
# Se usa Debian slim (glibc) y no Alpine: argon2 trae binarios precompilados para glibc
# (linux-x64 / linux-arm64), así que no hace falta compilarlo.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1 \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
# pnpm en la versión fijada en package.json (campo packageManager).
RUN corepack enable
WORKDIR /app

# --- Dependencias -----------------------------------------------------------
FROM base AS deps
# El motor de migraciones de Prisma necesita OpenSSL.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
# prisma.config.ts exige DATABASE_URL incluso para `prisma generate` (postinstall).
# Valor ficticio solo de build: en ejecución lo define docker-compose.yml.
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile

FROM deps AS source
COPY . .

# --- Migraciones y seed (servicio `migrate`) ----------------------------------
FROM source AS migrator
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

# --- Build ------------------------------------------------------------------
FROM source AS builder
# `next build` importa los módulos de servidor, que validan las variables de entorno.
# Secreto ficticio solo de build: esta etapa no llega a la imagen final.
ENV AUTH_SECRET=build-time-placeholder-not-used-at-runtime
RUN pnpm build

# --- Imagen final -----------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
# Usuario sin privilegios que trae la imagen oficial de Node.
USER node
EXPOSE 3000
CMD ["node", "server.js"]
