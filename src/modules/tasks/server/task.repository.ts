import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { TaskStatus } from "@/generated/prisma/enums";
import { utcDateToDateOnly } from "@/shared/lib/date-only";
import { db } from "@/shared/server/db";
import type { TaskDto } from "../domain/task.types";

const colorRefSelect = { id: true, name: true, color: true } as const;

const taskInclude = {
  priority: { select: { id: true, value: true, label: true } },
  project: { select: colorRefSelect },
  tags: { select: { tag: { select: colorRefSelect } }, orderBy: { tag: { name: "asc" } } },
} as const satisfies Prisma.TaskInclude;

type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

function toTaskDto(task: TaskWithRelations): TaskDto {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    project: task.project,
    tags: task.tags.map(({ tag }) => tag),
    dueDate: task.dueDate ? utcDateToDateOnly(task.dueDate) : null,
    position: task.position,
    completedAt: task.completedAt?.toISOString() ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

/** Datos mínimos de una tarea que necesita el servicio para aplicar reglas. */
export interface TaskState {
  id: string;
  status: TaskStatus;
  position: number;
  completedAt: Date | null;
}

const taskStateSelect = { id: true, status: true, position: true, completedAt: true } as const;

export async function listTasks(
  where: Prisma.TaskWhereInput,
  orderBy: Prisma.TaskOrderByWithRelationInput[],
): Promise<TaskDto[]> {
  const rows = await db.task.findMany({ where, orderBy, include: taskInclude });
  return rows.map(toTaskDto);
}

export async function findTask(userId: string, id: string): Promise<TaskDto | null> {
  const row = await db.task.findFirst({ where: { id, userId }, include: taskInclude });
  return row ? toTaskDto(row) : null;
}

export function findTaskState(userId: string, id: string): Promise<TaskState | null> {
  return db.task.findFirst({ where: { id, userId }, select: taskStateSelect });
}

/** Tarjetas indicadas por id que son del usuario (para validar las vecinas de un movimiento). */
export function findTaskStates(userId: string, ids: string[]): Promise<TaskState[]> {
  return db.task.findMany({ where: { userId, id: { in: ids } }, select: taskStateSelect });
}

/** Mayor posición de la columna, o `undefined` si está vacía. */
export async function findMaxPosition(
  userId: string,
  status: TaskStatus,
): Promise<number | undefined> {
  const { _max } = await db.task.aggregate({
    where: { userId, status },
    _max: { position: true },
  });
  return _max.position ?? undefined;
}

/** Ids de la columna en su orden actual, excluyendo `excludeId` (la tarjeta que se mueve). */
export async function listColumnIds(
  userId: string,
  status: TaskStatus,
  excludeId: string,
): Promise<string[]> {
  const rows = await db.task.findMany({
    where: { userId, status, id: { not: excludeId } },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

/** Asigna nuevas posiciones en una transacción (renumeración de una columna). */
export async function updatePositions(updates: { id: string; position: number }[]): Promise<void> {
  await db.$transaction(
    updates.map(({ id, position }) => db.task.update({ where: { id }, data: { position } })),
  );
}

export async function createTask(
  data: Omit<Prisma.TaskUncheckedCreateInput, "tags">,
  tagIds: string[],
): Promise<string> {
  const { id } = await db.task.create({
    data: { ...data, tags: { create: tagIds.map((tagId) => ({ tagId })) } },
    select: { id: true },
  });
  return id;
}

/**
 * Actualiza una tarea ya verificada como del usuario. Si llega `tagIds`, reemplaza el conjunto
 * de etiquetas en la misma transacción.
 */
export async function updateTask(
  id: string,
  data: Prisma.TaskUncheckedUpdateInput,
  tagIds?: string[],
): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.task.update({ where: { id }, data });
    if (tagIds) {
      await tx.taskTag.deleteMany({ where: { taskId: id } });
      await tx.taskTag.createMany({ data: tagIds.map((tagId) => ({ taskId: id, tagId })) });
    }
  });
}

export async function deleteTask(userId: string, id: string): Promise<boolean> {
  const { count } = await db.task.deleteMany({ where: { id, userId } });
  return count > 0;
}
