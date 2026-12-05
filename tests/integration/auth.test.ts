import { describe, expect, it } from "vitest";
import { POST as register } from "@/app/api/auth/register/route";
import type { PublicUser } from "@/modules/auth/domain/auth.schemas";
import { verifyCredentials } from "@/modules/auth/server/auth.service";
import { hashPassword } from "@/modules/auth/server/password";
import { ErrorCode } from "@/shared/lib/api-types";
import { db } from "@/shared/server/db";
import { createProject, createTask, createUser } from "./helpers/factories";
import { call } from "./helpers/http";
import { routes, type ErrorBody } from "./helpers/routes";
import { actAs } from "./helpers/session";

const PASSWORD = "secreto123";
const signUp = (body: unknown) => call<PublicUser & ErrorBody>(register, { method: "POST", body });

describe("Registro (F04)", () => {
  it("TC-I-01: crea el usuario con hash Argon2id y su proyecto Personal, sin exponer el hash", async () => {
    const { status, body } = await signUp({
      name: "Ana",
      email: "ana@example.com",
      password: PASSWORD,
    });

    expect(status).toBe(201);
    expect(body).toEqual({ id: expect.any(String), name: "Ana", email: "ana@example.com" });
    expect(body).not.toHaveProperty("passwordHash");

    const user = await db.user.findUniqueOrThrow({
      where: { id: body.id },
      include: { projects: true },
    });
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user.projects.map((project) => project.name)).toEqual(["Personal"]);
  });

  it("TC-I-02: datos inválidos dan 400 con detalle por campo", async () => {
    const { status, body } = await signUp({ name: "", email: "ana@", password: "1" });

    expect(status).toBe(400);
    expect(body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(Object.keys(body.error.details ?? {})).toEqual(
      expect.arrayContaining(["name", "email", "password"]),
    );
  });

  it("TC-I-03: un email ya registrado da 409, aunque cambien las mayúsculas", async () => {
    await createUser({ email: "ana@example.com" });

    const { status, body } = await signUp({
      name: "Otra Ana",
      email: "ANA@Example.com",
      password: PASSWORD,
    });

    expect(status).toBe(409);
    expect(body.error.code).toBe(ErrorCode.EMAIL_TAKEN);
  });

  it("TC-I-04: dos registros simultáneos con el mismo email: uno 201 y otro 409", async () => {
    const payload = { name: "Ana", email: "carrera@example.com", password: PASSWORD };

    const results = await Promise.all([signUp(payload), signUp(payload)]);

    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    expect(await db.user.count({ where: { email: payload.email } })).toBe(1);
  });
});

describe("Credenciales (F03)", () => {
  it("TC-I-05: verifyCredentials acepta la contraseña correcta y rechaza el resto sin dar pistas", async () => {
    const user = await createUser({
      email: "login@example.com",
      passwordHash: await hashPassword(PASSWORD),
    });

    await expect(
      verifyCredentials({ email: "login@example.com", password: PASSWORD }),
    ).resolves.toEqual({ id: user.id, name: user.name, email: user.email });
    await expect(
      verifyCredentials({ email: "login@example.com", password: "incorrecta" }),
    ).resolves.toBeNull();
    await expect(
      verifyCredentials({ email: "nadie@example.com", password: PASSWORD }),
    ).resolves.toBeNull();
  });
});

describe("Protección de la API (F02)", () => {
  it("TC-I-06: sin sesión, todos los endpoints protegidos responden 401", async () => {
    const owner = await createUser();
    const project = await createProject(owner.id);
    const task = await createTask(owner.id, project.id);
    const byId = { params: { id: task.id } };

    const responses = await Promise.all([
      call(routes.priorities.GET),
      call(routes.projects.GET),
      call(routes.projects.POST, { method: "POST", body: { name: "x", color: "#3498db" } }),
      call(routes.project.GET, { params: { id: project.id } }),
      call(routes.tags.GET),
      call(routes.tasks.GET),
      call(routes.tasks.POST, { method: "POST", body: { title: "x", projectId: project.id } }),
      call(routes.task.GET, byId),
      call(routes.task.DELETE, { method: "DELETE", ...byId }),
      call(routes.move.PATCH, { method: "PATCH", body: { status: "DONE" }, ...byId }),
      call(routes.stats.GET),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect((response.body as ErrorBody).error.code).toBe(ErrorCode.UNAUTHORIZED);
    }
    expect(await db.task.count()).toBe(1);
  });

  it("TC-I-07: la sesión de un usuario ya borrado no da acceso (401)", async () => {
    const user = await createUser();
    actAs(user.id);
    await db.user.delete({ where: { id: user.id } });

    const { status } = await call(routes.projects.GET);

    expect(status).toBe(401);
  });
});
