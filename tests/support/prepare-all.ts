/** Prepara las dos bases de datos de pruebas. Lo usa `scripts/setup-tests.sh`. */
import { prepareTestDatabase } from "./prepare-database";
import { E2E_DATABASE_URL, TEST_DATABASE_URL, databaseName } from "./test-env";

for (const url of [TEST_DATABASE_URL, E2E_DATABASE_URL]) {
  await prepareTestDatabase(url);
  console.log(`  ✓ ${databaseName(url)} lista (creada si no existía y migrada)`);
}
