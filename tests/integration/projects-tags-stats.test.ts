import { beforeEach, describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { COMPLETED_WINDOW_DAYS } from "@/modules/stats/domain/stats.types";
import { ErrorCode } from "@/shared/lib/api-types";
import { addDays, localDateOnly } from "@/shared/lib/date-only";
import { db } from "@/shared/server/db";
import {
  createProject,
  createTag,
  createTask,
  createUser,
  createUserWithProject,
} from "./helpers/factories";
import { api, type ErrorBody } from "./helpers/routes";
import { actAs } from "./helpers/session";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * MS_PER_DAY);
const errorCode = (body: unknown) => (body as ErrorBody).error.code;

describe("Proyectos (F16)", () => {
  let userId: string;

  beforeEach(async () => {
    userId = (await createUser()).id;
    actAs(userId);
  });

  it("TC-I-29: crear y editar normalizan el color a minúsculas", async () => {
    const created = await api.createProject({ name: "Trabajo", color: "#C97B26" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: "Trabajo", color: "#c97b26", description: null });

    const updated = await api.updateProject(created.body.id, { color: "#1E699A" });
    expect(updated.status).toBe(200);
    expect(updated.body.color).toBe("#1e699a");
  });

  it("TC-I-30: un nombre duplicado da 409 al crear y al renombrar", async () => {
    await createProject(userId, { name: "Trabajo" });
    const other = await createProject(userId, { name: "Estudios" });

    const duplicate = await api.createProject({ name: "Trabajo", color: "#3498db" });
    expect(duplicate.status).toBe(409);
    expect(errorCode(duplicate.body)).toBe(ErrorCode.PROJECT_NAME_TAKEN);

    const rename = await api.updateProject(other.id, { name: "Trabajo" });
    expect(rename.status).toBe(409);
    expect(errorCode(rename.body)).toBe(ErrorCode.PROJECT_NAME_TAKEN);
  });

  it("TC-I-31: los contadores reflejan las tareas totales y completadas", async () => {
    const project = await createProject(userId);
    await createTask(userId, project.id, { status: TaskStatus.TODO });
    await createTask(userId, project.id, { status: TaskStatus.IN_PROGRESS });
    await createTask(userId, project.id, { status: TaskStatus.DONE });

    const { body } = await api.listProjects();

    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({ taskCount: 3, doneCount: 1 });
  });

  it("TC-I-32: borrar un proyecto, incluso el último, borra sus tareas en cascada", async () => {
    const project = await createProject(userId);
    await createTask(userId, project.id);
    await createTask(userId, project.id);

    expect((await api.deleteProject(project.id)).status).toBe(204);
    expect(await db.task.count({ where: { projectId: project.id } })).toBe(0);
    expect((await api.listProjects()).body).toEqual([]);
  });
});

describe("Etiquetas (F18)", () => {
  it("TC-I-33: CRUD de etiquetas con 409 por nombre duplicado", async () => {
    const user = await createUser();
    actAs(user.id);

    const created = await api.createTag({ name: "urgente", color: "#A46011" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: "urgente", color: "#a46011", taskCount: 0 });

    const duplicate = await api.createTag({ name: "urgente", color: "#3498db" });
    expect(duplicate.status).toBe(409);
    expect(errorCode(duplicate.body)).toBe(ErrorCode.TAG_NAME_TAKEN);

    const renamed = await api.updateTag(created.body.id, { name: "crítico" });
    expect(renamed.status).toBe(200);
    expect(renamed.body.name).toBe("crítico");

    expect((await api.deleteTag(created.body.id)).status).toBe(204);
    expect((await api.listTags()).body).toEqual([]);
  });

  it("TC-I-34: borrar una etiqueta en uso la quita de las tareas sin borrarlas", async () => {
    const { user, project } = await createUserWithProject();
    const tag = await createTag(user.id);
    const task = await createTask(user.id, project.id, { tagIds: [tag.id] });
    actAs(user.id);

    expect((await api.deleteTag(tag.id)).status).toBe(204);

    const { status, body } = await api.getTask(task.id);
    expect(status).toBe(200);
    expect(body.tags).toEqual([]);
  });
});

describe("Estadísticas (F11)", () => {
  it("TC-I-36: totales, vencidas, próximas, progreso y serie de 14 días con datos sembrados", async () => {
    const { user, project } = await createUserWithProject();
    const empty = await createProject(user.id, { name: "Vacío" });
    const today = localDateOnly();
    actAs(user.id);

    await createTask(user.id, project.id, { title: "Vencida", dueDate: addDays(today, -1) });
    await createTask(user.id, project.id, {
      title: "Próxima",
      status: TaskStatus.IN_PROGRESS,
      dueDate: addDays(today, 2),
    });
    await createTask(user.id, project.id, { title: "Lejana", dueDate: addDays(today, 30) });
    await createTask(user.id, project.id, {
      title: "Hecha hoy",
      status: TaskStatus.DONE,
      completedAt: new Date(),
    });
    await createTask(user.id, project.id, {
      title: "Hecha hace 3 días",
      status: TaskStatus.DONE,
      completedAt: daysAgo(3),
    });
    await createTask(user.id, project.id, {
      title: "Hecha hace 40 días",
      status: TaskStatus.DONE,
      completedAt: daysAgo(40),
    });

    const { status, body } = await api.stats();

    expect(status).toBe(200);
    expect(body.totals).toEqual({
      total: 6,
      todo: 2,
      inProgress: 1,
      done: 3,
      overdue: 1,
      dueSoon: 1,
    });

    const byName = Object.fromEntries(body.projects.map((p) => [p.name, p]));
    expect(byName[project.name]).toMatchObject({ total: 6, done: 3, percent: 50 });
    expect(byName[empty.name]).toMatchObject({ total: 0, done: 0, percent: 0 });

    expect(body.completedPerDay).toHaveLength(COMPLETED_WINDOW_DAYS);
    expect(body.completedPerDay.at(-1)).toEqual({ date: today, count: 1 });
    // La completada hace 40 días queda fuera de la ventana.
    expect(body.completedPerDay.reduce((sum, day) => sum + day.count, 0)).toBe(2);
  });
});
