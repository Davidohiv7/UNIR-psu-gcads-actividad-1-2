/**
 * Se carga antes de cada archivo de integración.
 *  - Sustituye la sesión de Auth.js por una controlada desde el test (`actAs`). Solo se sustituye
 *    `auth()`: `requireUserId` sigue siendo el real, así que se prueba también que el usuario exista.
 *  - Vacía las tablas antes de cada test, conservando el catálogo de prioridades.
 */
import { afterAll, beforeEach, vi } from "vitest";
import { db } from "@/shared/server/db";
import { assertTestDatabase } from "../support/test-env";
import { resetSession, sessionState } from "./helpers/session";

vi.mock("@/modules/auth/server/auth", () => ({
  auth: async () =>
    sessionState.userId ? { user: { id: sessionState.userId }, expires: "2099-01-01" } : null,
  handlers: {},
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

assertTestDatabase(process.env.DATABASE_URL ?? "");

/** Tablas con datos de usuario; `Priority` es catálogo y se conserva. */
const USER_TABLES = ["TaskTag", "Task", "Tag", "Project", "User"];

beforeEach(async () => {
  resetSession();
  await db.$executeRawUnsafe(
    `TRUNCATE ${USER_TABLES.map((table) => `"${table}"`).join(", ")} RESTART IDENTITY CASCADE`,
  );
});

afterAll(async () => {
  await db.$disconnect();
});
