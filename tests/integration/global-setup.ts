/**
 * Se ejecuta una vez antes de la suite de integración: prepara `taskflow_test`
 * (la crea si no existe y le aplica las migraciones, que incluyen el catálogo de prioridades).
 */
import { prepareTestDatabase } from "../support/prepare-database";
import { TEST_DATABASE_URL } from "../support/test-env";

export default async function globalSetup(): Promise<void> {
  await prepareTestDatabase(TEST_DATABASE_URL);
}
