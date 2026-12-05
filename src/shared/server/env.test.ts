import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const validEnv = {
  DATABASE_URL: "postgresql://taskflow:taskflow@localhost:5432/taskflow",
  AUTH_SECRET: "x".repeat(32),
};

describe("parseEnv (F19)", () => {
  it("TC-U-55: acepta una configuración válida y aplica los valores por defecto", () => {
    const env = parseEnv(validEnv);
    expect(env.SESSION_MAX_AGE_HOURS).toBe(8);
    expect(env.NODE_ENV).toBe("development");
    expect(parseEnv({ ...validEnv, SESSION_MAX_AGE_HOURS: "24" }).SESSION_MAX_AGE_HOURS).toBe(24);
  });

  it("TC-U-56: rechaza una URL que no es de PostgreSQL y un secreto corto", () => {
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: "file:./dev.db" })).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ ...validEnv, AUTH_SECRET: "corto" })).toThrow(/AUTH_SECRET/);
  });

  it("TC-U-56: con el entorno vacío enumera todas las variables inválidas a la vez", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL[\s\S]*AUTH_SECRET/);
  });
});
