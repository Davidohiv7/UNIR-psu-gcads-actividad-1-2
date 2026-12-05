import { describe, expect, it } from "vitest";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  loginSchema,
  registerFormSchema,
  registerSchema,
} from "./auth.schemas";

const registration = { name: "Ana", email: "ana@example.com", password: "secreto123" };

describe("registerSchema (F04)", () => {
  it("TC-U-15: normaliza el email (espacios y mayúsculas) y recorta el nombre", () => {
    expect(
      registerSchema.parse({ ...registration, name: "  Ana  ", email: "  Ana@Example.COM " }),
    ).toEqual(registration);
  });

  it.each([
    [PASSWORD_MIN_LENGTH - 1, false],
    [PASSWORD_MIN_LENGTH, true],
    [PASSWORD_MAX_LENGTH, true],
    [PASSWORD_MAX_LENGTH + 1, false],
  ])("TC-U-16: contraseña de %i caracteres → válida=%s", (length, ok) => {
    expect(
      registerSchema.safeParse({ ...registration, password: "x".repeat(length) }).success,
    ).toBe(ok);
  });
});

describe("registerFormSchema (F04)", () => {
  it("TC-U-17: la confirmación distinta da error en confirmPassword", () => {
    const result = registerFormSchema.safeParse({ ...registration, confirmPassword: "otra-cosa" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
    expect(
      registerFormSchema.safeParse({ ...registration, confirmPassword: registration.password })
        .success,
    ).toBe(true);
  });
});

describe("loginSchema (F03)", () => {
  it("TC-U-18: exige contraseña y email válido", () => {
    expect(loginSchema.safeParse({ email: "ana@example.com", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "ana@", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "ana@example.com", password: "x" }).success).toBe(true);
  });
});
