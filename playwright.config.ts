import { defineConfig, devices } from "@playwright/test";
import { E2E_DATABASE_URL, TEST_AUTH_SECRET } from "./tests/support/test-env";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

/**
 * Pruebas E2E (docs/plan-pruebas.md, fase 6). La app se sirve con el build de producción
 * (salida standalone, como en Docker) contra la base de datos `taskflow_e2e`.
 */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  // Una sola base de datos y un solo servidor: ejecución en serie, más estable.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [["list"], ["html", { outputFolder: "tests/reports/playwright", open: "never" }]],
  outputDir: "tests/reports/playwright-artifacts",
  use: {
    baseURL: BASE_URL,
    locale: "es-ES",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "sh scripts/e2e-server.sh",
    url: `${BASE_URL}/login`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    stdout: "pipe",
    env: {
      PORT: String(PORT),
      DATABASE_URL: E2E_DATABASE_URL,
      AUTH_SECRET: TEST_AUTH_SECRET,
      TZ: process.env.TZ ?? "Europe/Madrid",
    },
  },
});
