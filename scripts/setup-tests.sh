#!/bin/sh
# Prepara el entorno de pruebas en una máquina con Node 22+, pnpm y Docker (docs/plan-pruebas.md).
# Uso: pnpm test:setup   (o: sh scripts/setup-tests.sh)
set -e

echo "1/4 Instalando dependencias (incluye Vitest y Playwright)..."
pnpm install

echo "2/4 Levantando PostgreSQL (servicio db de docker-compose.yml)..."
docker compose up -d --wait db

echo "3/4 Preparando las bases de datos de pruebas (taskflow_test y taskflow_e2e)..."
node --import tsx tests/support/prepare-all.ts

echo "4/4 Instalando el navegador de Playwright (Chromium)..."
pnpm exec playwright install chromium

echo ""
echo "Entorno listo. Ejecuta:"
echo "  pnpm test:unit          pruebas unitarias"
echo "  pnpm test:integration   pruebas de integración (PostgreSQL)"
echo "  pnpm test:e2e           pruebas E2E (Playwright)"
echo "  pnpm test               las tres capas"
echo "  pnpm test:coverage      unitarias + integración con cobertura"
