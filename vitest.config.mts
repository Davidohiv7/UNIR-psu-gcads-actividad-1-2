import "dotenv/config";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// La config no importa tests/support/test-env.ts (el cargador de configuración de Vite no admite
// módulos TS sin extensión). Calcula aquí la URL de pruebas y la publica en TEST_DATABASE_URL,
// que test-env.ts usa con prioridad: así globalSetup y los tests apuntan a la misma base.
const DEFAULT_DEV_URL = "postgresql://taskflow:taskflow@localhost:5432/taskflow";
const TEST_DATABASE_NAME = "taskflow_test";
const TEST_AUTH_SECRET = "test-only-secret-for-automated-tests-0123456789";

function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const url = new URL(process.env.DATABASE_URL ?? DEFAULT_DEV_URL);
  url.pathname = `/${TEST_DATABASE_NAME}`;
  return url.toString();
}

const TEST_DATABASE_URL = testDatabaseUrl();
process.env.TEST_DATABASE_URL = TEST_DATABASE_URL;

/**
 * Dos proyectos de Vitest (docs/plan-pruebas.md):
 *  - unit:        funciones puras junto al código (src/**\/*.test.ts), sin BD.
 *  - integration: Route Handlers contra PostgreSQL `taskflow_test` (tests/integration).
 * La cobertura se mide con los dos juntos (`pnpm test:coverage`).
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fromRoot("./src"),
      "server-only": fromRoot("./tests/support/server-only.stub.ts"),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/global-setup.ts"],
          setupFiles: ["tests/integration/setup.ts"],
          // Una sola base de datos compartida: los archivos se ejecutan uno tras otro.
          fileParallelism: false,
          env: {
            DATABASE_URL: TEST_DATABASE_URL,
            AUTH_SECRET: TEST_AUTH_SECRET,
            NODE_ENV: "test",
          },
          testTimeout: 20_000,
          hookTimeout: 60_000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      reportsDirectory: "tests/reports/coverage",
      reporter: ["text-summary", "text", "html"],
      include: ["src/modules/**/{domain,server}/**/*.ts", "src/shared/{lib,server}/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.d.ts", "src/generated/**"],
      thresholds: {
        "src/modules/*/domain/**": { lines: 90 },
        "src/modules/*/server/**": { lines: 80 },
      },
    },
  },
});
