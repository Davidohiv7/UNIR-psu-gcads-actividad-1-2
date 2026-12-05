/**
 * Crea (si no existe) una base de datos de pruebas y le aplica las migraciones de Prisma.
 * Se usa en el globalSetup de integración y de E2E, y desde `scripts/setup-tests.sh`.
 */
import { execFileSync } from "node:child_process";
import { Client } from "pg";
import { assertTestDatabase, databaseName } from "./test-env";

const MAINTENANCE_DATABASE = "postgres";
const DUPLICATE_DATABASE_ERROR = "42P04";

async function createDatabaseIfMissing(url: string): Promise<void> {
  const admin = new URL(url);
  admin.pathname = `/${MAINTENANCE_DATABASE}`;
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    // El nombre viene de nuestra propia configuración y ya pasó assertTestDatabase.
    await client.query(`CREATE DATABASE "${databaseName(url)}"`);
  } catch (error) {
    if ((error as { code?: string }).code !== DUPLICATE_DATABASE_ERROR) throw error;
  } finally {
    await client.end();
  }
}

function migrate(url: string): void {
  execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}

export async function prepareTestDatabase(url: string): Promise<void> {
  assertTestDatabase(url);
  await createDatabaseIfMissing(url);
  migrate(url);
}
