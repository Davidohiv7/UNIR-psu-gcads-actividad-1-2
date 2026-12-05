import { beforeEach, describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { PRIORITY_VALUE } from "@/modules/tasks/domain/priority";
import { SortOrder, TaskSort } from "@/modules/tasks/domain/task.schemas";
import { ErrorCode } from "@/shared/lib/api-types";
import { addDays, localDateOnly } from "@/shared/lib/date-only";
import { db } from "@/shared/server/db";
import {
  createProject,
  createTag,
  createTask,
  createUserWithProject,
  priorityId,
} from "./helpers/factories";
import { api, type ErrorBody } from "./helpers/routes";
import { actAs } from "./helpers/session";

let ctx: Awaited<ReturnType<typeof createUserWithProject>>;
const titles = (tasks: { title: string }[]) => tasks.map((task) => task.title);

beforeEach(async () => {
  ctx = await createUserWithProject();
  actAs(ctx.user.id);
});

describe("Alta y edición de tareas (F05, F06)", () => {
  it("TC-I-13: con solo título y proyecto aplica los valores por defecto y va al final de la columna", async () => {
    const existing = await createTask(ctx.user.id, ctx.project.id, { position: 5000 });

    const { status, body } = await api.createTask({ title: "Nueva", projectId: ctx.project.id });

    expect(status).toBe(201);
    expect(body).toMatchObject({
      title: "Nueva",
      status: TaskStatus.TODO,
      priority: { value: PRIORITY_VALUE.MEDIUM, label: "Media" },
      dueDate: null,
      completedAt: null,
      tags: [],
    });
    expect(body.position).toBeGreaterThan(existing.position);
  });

  it("TC-I-14: con todos los campos guarda la fecha sin hora y elimina etiquetas duplicadas", async () => {
    const tag = await createTag(ctx.user.id, { name: "urgente" });

    const { status, body } = await api.createTask({
      title: "Completa",
      description: "Detalle",
      projectId: ctx.project.id,
      status: TaskStatus.IN_PROGRESS,
      priorityId: await priorityId(PRIORITY_VALUE.HIGH),
      dueDate: "2026-12-20",
      tagIds: [tag.id, tag.id],
    });

    expect(status).toBe(201);
    expect(body).toMatchObject({
      description: "Detalle",
      status: TaskStatus.IN_PROGRESS,
      priority: { label: "Alta" },
      dueDate: "2026-12-20",
      tags: [{ id: tag.id, name: "urgente" }],
    });
  });

  it("TC-I-15: una prioridad inexistente da 404", async () => {
    const { status, body } = await api.createTask({
      title: "x",
      projectId: ctx.project.id,
      priorityId: 99,
    });

    expect(status).toBe(404);
    expect((body as unknown as ErrorBody).error.message).toBe("Prioridad no encontrada");
  });

  it("TC-I-16: completedAt se fija, se limpia y se conserva según las transiciones de estado", async () => {
    const created = await api.createTask({
      title: "Hecha",
      projectId: ctx.project.id,
      status: TaskStatus.DONE,
    });
    expect(created.body.completedAt).not.toBeNull();

    const reopened = await api.updateTask(created.body.id, { status: TaskStatus.TODO });
    expect(reopened.body.completedAt).toBeNull();

    const done = await api.updateTask(created.body.id, { status: TaskStatus.DONE });
    expect(done.body.completedAt).not.toBeNull();

    const stillDone = await api.updateTask(created.body.id, {
      status: TaskStatus.DONE,
      title: "Hecha (editada)",
    });
    expect(stillDone.body.completedAt).toBe(done.body.completedAt);
  });

  it("TC-I-17: un PATCH puede quitar todas las etiquetas y la fecha límite", async () => {
    const tag = await createTag(ctx.user.id);
    const task = await createTask(ctx.user.id, ctx.project.id, {
      dueDate: "2026-12-20",
      tagIds: [tag.id],
    });

    const { status, body } = await api.updateTask(task.id, { tagIds: [], dueDate: null });

    expect(status).toBe(200);
    expect(body).toMatchObject({ tags: [], dueDate: null });
  });

  it("TC-I-18: un PATCH vacío y un criterio de orden desconocido dan 400 con detalle", async () => {
    const task = await createTask(ctx.user.id, ctx.project.id);

    const emptyPatch = await api.updateTask(task.id, {});
    const badSort = await api.listTasks({ sort: "titulo" });

    for (const response of [emptyPatch, badSort]) {
      expect(response.status).toBe(400);
      expect((response.body as unknown as ErrorBody).error.code).toBe(ErrorCode.VALIDATION_ERROR);
    }
    expect((badSort.body as unknown as ErrorBody).error.details).toHaveProperty("sort");
  });

  it("TC-I-23: borrar una tarea da 204, deja de existir y se borran sus etiquetas asociadas", async () => {
    const tag = await createTag(ctx.user.id);
    const task = await createTask(ctx.user.id, ctx.project.id, { tagIds: [tag.id] });

    expect((await api.deleteTask(task.id)).status).toBe(204);
    expect((await api.getTask(task.id)).status).toBe(404);
    expect(await db.taskTag.count({ where: { taskId: task.id } })).toBe(0);
    expect(await db.tag.count({ where: { id: tag.id } })).toBe(1);
  });
});

describe("Filtros, búsqueda y orden en la base de datos (F08, F10)", () => {
  it("TC-I-19: los filtros se combinan y devuelven exactamente las tareas que cumplen todos", async () => {
    const other = await createProject(ctx.user.id, { name: "Otro" });
    const tag = await createTag(ctx.user.id);
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Objetivo",
      status: TaskStatus.TODO,
      priority: PRIORITY_VALUE.HIGH,
      tagIds: [tag.id],
    });
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Sin etiqueta",
      status: TaskStatus.TODO,
      priority: PRIORITY_VALUE.HIGH,
    });
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Prioridad baja",
      status: TaskStatus.TODO,
      priority: PRIORITY_VALUE.LOW,
      tagIds: [tag.id],
    });
    await createTask(ctx.user.id, other.id, {
      title: "Otro proyecto",
      status: TaskStatus.TODO,
      priority: PRIORITY_VALUE.HIGH,
      tagIds: [tag.id],
    });
    const high = await priorityId(PRIORITY_VALUE.HIGH);

    const combined = await api.listTasks({
      projectId: ctx.project.id,
      status: TaskStatus.TODO,
      priorityId: high,
      tagId: tag.id,
    });
    expect(titles(combined.body)).toEqual(["Objetivo"]);

    const byTag = await api.listTasks({ tagId: tag.id });
    expect(titles(byTag.body).sort()).toEqual(["Objetivo", "Otro proyecto", "Prioridad baja"]);

    const byProject = await api.listTasks({ projectId: other.id });
    expect(titles(byProject.body)).toEqual(["Otro proyecto"]);
  });

  it("TC-I-20: vencidas = fecha anterior a hoy y no completada (valores límite ayer, hoy, mañana)", async () => {
    const today = localDateOnly();
    await createTask(ctx.user.id, ctx.project.id, { title: "Ayer", dueDate: addDays(today, -1) });
    await createTask(ctx.user.id, ctx.project.id, { title: "Hoy", dueDate: today });
    await createTask(ctx.user.id, ctx.project.id, { title: "Mañana", dueDate: addDays(today, 1) });
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Ayer, completada",
      dueDate: addDays(today, -1),
      status: TaskStatus.DONE,
    });

    const { body } = await api.listTasks({ overdue: true });

    expect(titles(body)).toEqual(["Ayer"]);
  });

  it("TC-I-21: la búsqueda ignora mayúsculas (también acentuadas) pero no los acentos", async () => {
    await createTask(ctx.user.id, ctx.project.id, { title: "Árbol de Navidad" });
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Comprar luces",
      description: "Para el ÁRBOL",
    });

    expect(titles((await api.listTasks({ q: "ÁRBOL" })).body).sort()).toEqual([
      "Comprar luces",
      "Árbol de Navidad",
    ]);
    expect((await api.listTasks({ q: "árbol" })).body).toHaveLength(2);
    // Limitación documentada (decisión 5 de la Actividad 1): sin `unaccent`, "arbol" no encuentra "Árbol".
    expect((await api.listTasks({ q: "arbol" })).body).toEqual([]);
  });

  it("TC-I-22: ordena por prioridad del catálogo y por fecha con las tareas sin fecha al final", async () => {
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Baja",
      priority: PRIORITY_VALUE.LOW,
      dueDate: "2026-12-10",
    });
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Alta",
      priority: PRIORITY_VALUE.HIGH,
      dueDate: null,
    });
    await createTask(ctx.user.id, ctx.project.id, {
      title: "Media",
      priority: PRIORITY_VALUE.MEDIUM,
      dueDate: "2026-12-01",
    });

    const byPriority = await api.listTasks({ sort: TaskSort.PRIORITY, order: SortOrder.DESC });
    expect(titles(byPriority.body)).toEqual(["Alta", "Media", "Baja"]);

    const byDateAsc = await api.listTasks({ sort: TaskSort.DUE_DATE, order: SortOrder.ASC });
    expect(titles(byDateAsc.body)).toEqual(["Media", "Baja", "Alta"]);

    const byDateDesc = await api.listTasks({ sort: TaskSort.DUE_DATE, order: SortOrder.DESC });
    expect(titles(byDateDesc.body)).toEqual(["Baja", "Media", "Alta"]);
  });
});
