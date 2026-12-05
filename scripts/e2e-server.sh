#!/bin/sh
# Servidor de la app para las pruebas E2E: build de producción (salida standalone, como la
# imagen Docker) servido en $PORT contra $DATABASE_URL (taskflow_e2e). Lo arranca Playwright.
set -e

case "$DATABASE_URL" in
  *_e2e) ;;
  *) echo "e2e-server: DATABASE_URL debe apuntar a una base *_e2e" >&2; exit 1 ;;
esac

export NEXT_TELEMETRY_DISABLED=1
pnpm exec next build

# La salida standalone no incluye los estáticos: se copian como en el Dockerfile.
rm -rf .next/standalone/.next/static
cp -R .next/static .next/standalone/.next/static

cd .next/standalone
HOSTNAME=127.0.0.1 NODE_ENV=production exec node server.js
