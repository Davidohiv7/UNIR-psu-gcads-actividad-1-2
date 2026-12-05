import { beforeEach, describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { ErrorCode } from "@/shared/lib/api-types";
import { db } from "@/shared/server/db";
import { createTag, createTask, createUserWithProject } from "./helpers/factories";
import { api, type ErrorBody } from "./helpers/routes";
import { actAs } from "./helpers/session";

/**
 * RF-05: un usuario nunca puede leer ni modificar recursos de otro. Los recursos ajenos se
 * tratan como inexistentes (404), para no revelar que existen.
 */
describe("Aislamiento entre usuarios (F01)", () => {
  let a: Awaited<ReturnType<typeof createUserWithProject>>;
  let b: Awaited<ReturnType<typeof createUserWithProject>>;

  beforeEach(async () => {
    a = await createUserWithProject();
    b = await createUserWithProject();
  });

  const expectNotFound = (response: { status: number; body: unknown }) => {
    expect(response.status).toBe(404);
    expect((response.body as ErrorBody).error.code).toBe(ErrorCode.NOT_FOUND);
  };

  it("TC-I-08: B no puede leer, editar ni borrar un proyecto de A", async () => {
    actAs(b.user.id);

    expectNotFound(await api.getProject(a.project.id));
    expectNotFound(await api.updateProject(a.project.id, { name: "Hackeado" }));
    expectNotFound(await api.deleteProject(a.project.id));

    const intact = await db.project.findUniqueOrThrow({ where: { id: a.project.id } });
    expect(intact.name).toBe(a.project.name);
  });

  it("TC-I-09: B no puede leer, editar, borrar ni mover una tarea de A", async () => {
    const task = await createTask(a.user.id, a.project.id, { title: "Privada" });
    actAs(b.user.id);

    expectNotFound(await api.getTask(task.id));
    expectNotFound(await api.updateTask(task.id, { title: "Hackeada" }));
    expectNotFound(await api.deleteTask(task.id));
    expectNotFound(await api.moveTask(task.id, { status: TaskStatus.DONE }));

    const intact = await db.task.findUniqueOrThrow({ where: { id: task.id } });
    expect(intact).toMatchObject({ title: "Privada", status: TaskStatus.TODO });
  });

  it("TC-I-10: B no puede crear tareas en un proyecto de A ni con etiquetas de A", async () => {
    const tagOfA = await createTag(a.user.id);
    actAs(b.user.id);

    expectNotFound(await api.createTask({ title: "x", projectId: a.project.id }));
    expectNotFound(
      await api.createTask({ title: "x", projectId: b.project.id, tagIds: [tagOfA.id] }),
    );
    expect(await db.task.count()).toBe(0);
  });

  it("TC-I-11: en los listados y estadísticas de B no aparece nada de A", async () => {
    await createTag(a.user.id);
    await createTask(a.user.id, a.project.id, { status: TaskStatus.DONE });
    actAs(b.user.id);

    expect((await api.listTasks()).body).toEqual([]);
    expect((await api.listTags()).body).toEqual([]);
    expect((await api.listProjects()).body.map((project) => project.id)).toEqual([b.project.id]);
    expect((await api.stats()).body.totals.total).toBe(0);
  });

  it("TC-I-12: B no puede usar una tarea de A como vecina al mover", async () => {
    const taskOfA = await createTask(a.user.id, a.project.id);
    const taskOfB = await createTask(b.user.id, b.project.id);
    actAs(b.user.id);

    expectNotFound(
      await api.moveTask(taskOfB.id, { status: TaskStatus.TODO, beforeId: taskOfA.id }),
    );
  });
});
