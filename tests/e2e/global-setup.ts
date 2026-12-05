/**
 * Antes de la suite E2E: prepara `taskflow_e2e` (la crea si no existe y la migra) y la deja
 * vacía de datos de usuario. Cada test crea después su propio usuario.
 */
import { Client } from "pg";
import { prepareTestDatabase } from "../support/prepare-database";
import { E2E_DATABASE_URL, assertTestDatabase } from "../support/test-env";

const USER_TABLES = ["TaskTag", "Task", "Tag", "Project", "User"];

export default async function globalSetup(): Promise<void> {
  assertTestDatabase(E2E_DATABASE_URL);
  await prepareTestDatabase(E2E_DATABASE_URL);
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    await client.query(
      `TRUNCATE ${USER_TABLES.map((table) => `"${table}"`).join(", ")} RESTART IDENTITY CASCADE`,
    );
  } finally {
    await client.end();
  }
}
