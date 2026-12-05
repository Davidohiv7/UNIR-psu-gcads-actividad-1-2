/**
 * Configuración compartida del entorno de pruebas: URLs de las bases de datos de test y la
 * salvaguarda que impide ejecutar tests contra la base de datos de desarrollo.
 */
import "dotenv/config";

const DEFAULT_DEV_URL = "postgresql://taskflow:taskflow@localhost:5432/taskflow";
const ALLOWED_TEST_DB_SUFFIXES = ["_test", "_e2e"];

/** Secreto fijo para los tests: no es el de desarrollo y nunca se usa fuera de las pruebas. */
export const TEST_AUTH_SECRET = "test-only-secret-for-automated-tests-0123456789";

/** Misma conexión que la de desarrollo (`.env`), pero apuntando a otra base de datos. */
function withDatabase(url: string, database: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

const devUrl = process.env.DATABASE_URL ?? DEFAULT_DEV_URL;

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? withDatabase(devUrl, "taskflow_test");
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? withDatabase(devUrl, "taskflow_e2e");

export function databaseName(url: string): string {
  return new URL(url).pathname.replace(/^\//, "");
}

/**
 * Aborta si la URL no apunta a una base de datos de pruebas. Los tests vacían tablas:
 * ejecutarlos contra `taskflow` borraría los datos de desarrollo.
 */
export function assertTestDatabase(url: string): void {
  const name = databaseName(url);
  if (!ALLOWED_TEST_DB_SUFFIXES.some((suffix) => name.endsWith(suffix))) {
    throw new Error(
      `Base de datos "${name}" rechazada: los tests solo se ejecutan contra bases que terminan en ${ALLOWED_TEST_DB_SUFFIXES.join(" o ")}.`,
    );
  }
}
