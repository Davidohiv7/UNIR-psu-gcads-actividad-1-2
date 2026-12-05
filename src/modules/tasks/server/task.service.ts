import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { TaskStatus } from "@/generated/prisma/enums";
import {
  evenlySpacedPositions,
  needsRebalance,
  positionBetween,
} from "@/modules/board/domain/position";
import { projectExists } from "@/modules/projects/server/project.repository";
import { countOwnedTags } from "@/modules/tags/server/tag.repository";
import { dateOnlyToUtcDate, localDateOnly } from "@/shared/lib/date-only";
import { NotFoundError, ValidationError } from "@/shared/server/http/errors";
import { DEFAULT_PRIORITY_VALUE } from "../domain/priority";
import type {
  CreateTaskInput,
  MoveTaskInput,
  TaskFilters,
  UpdateTaskInput,
} from "../domain/task.schemas";
import { resolveCompletedAt } from "../domain/task.rules";
import type { TaskDto } from "../domain/task.types";
import { findPriorityById, findPriorityByValue } from "./priority.repository";
import { buildTaskOrderBy, buildTaskWhere } from "./task.query";
import * as taskRepository from "./task.repository";

const MESSAGES = {
  taskNotFound: "Tarea no encontrada",
  projectNotFound: "Proyecto no encontrado",
  priorityNotFound: "Prioridad no encontrada",
  tagNotFound: "Alguna etiqueta no existe",
  neighbourNotFound: "Tarjeta vecina no encontrada",
  neighbourWrongColumn: "Las tarjetas vecinas deben estar en la columna destino",
  neighboursOutOfOrder: "La tarjeta anterior debe ir antes que la siguiente",
} as const;

// --- Validaciones de pertenencia: un recurso ajeno se trata como inexistente (RF-05) ---

async function assertProject(userId: string, projectId: string): Promise<void> {
  if (!(await projectExists(userId, projectId))) throw new NotFoundError(MESSAGES.projectNotFound);
}

async function resolvePriorityId(priorityId: number | undefined): Promise<number> {
  const priority = priorityId
    ? await findPriorityById(priorityId)
    : await findPriorityByValue(DEFAULT_PRIORITY_VALUE);
  if (!priority) throw new NotFoundError(MESSAGES.priorityNotFound);
  return priority.id;
}

async function assertTags(userId: string, tagIds: string[]): Promise<void> {
  if (tagIds.length === 0) return;
  if ((await countOwnedTags(userId, tagIds)) !== tagIds.length) {
    throw new NotFoundError(MESSAGES.tagNotFound);
  }
}

async function getTaskStateOrThrow(userId: string, id: string) {
  const task = await taskRepository.findTaskState(userId, id);
  if (!task) throw new NotFoundError(MESSAGES.taskNotFound);
  return task;
}

/** Posición al final de una columna: las tareas nuevas o que cambian de estado van abajo. */
async function endOfColumn(userId: string, status: TaskStatus): Promise<number> {
  return positionBetween(await taskRepository.findMaxPosition(userId, status));
}

// --- Casos de uso ---

export function listTasks(userId: string, filters: TaskFilters): Promise<TaskDto[]> {
  const { sort, order, ...criteria } = filters;
  return taskRepository.listTasks(
    buildTaskWhere(userId, criteria, localDateOnly()),
    buildTaskOrderBy(sort, order),
  );
}

export async function getTask(userId: string, id: string): Promise<TaskDto> {
  const task = await taskRepository.findTask(userId, id);
  if (!task) throw new NotFoundError(MESSAGES.taskNotFound);
  return task;
}

/** RF-20 a RF-24, RF-31. */
export async function createTask(userId: string, input: CreateTaskInput): Promise<TaskDto> {
  const tagIds = input.tagIds ?? [];
  await assertProject(userId, input.projectId);
  await assertTags(userId, tagIds);
  const status = input.status ?? TaskStatus.TODO;
  const now = new Date();

  const id = await taskRepository.createTask(
    {
      userId,
      projectId: input.projectId,
      priorityId: await resolvePriorityId(input.priorityId),
      title: input.title,
      description: input.description ?? null,
      status,
      dueDate: input.dueDate ? dateOnlyToUtcDate(input.dueDate) : null,
      position: await endOfColumn(userId, status),
      completedAt: resolveCompletedAt(TaskStatus.TODO, status, null, now),
    },
    tagIds,
  );
  return getTask(userId, id);
}

/** RF-23, RF-24. `tagIds`, si llega, reemplaza el conjunto de etiquetas. */
export async function updateTask(
  userId: string,
  id: string,
  input: UpdateTaskInput,
): Promise<TaskDto> {
  const current = await getTaskStateOrThrow(userId, id);
  if (input.projectId) await assertProject(userId, input.projectId);
  if (input.tagIds) await assertTags(userId, input.tagIds);

  const data: Prisma.TaskUncheckedUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.projectId !== undefined) data.projectId = input.projectId;
  if (input.priorityId !== undefined) data.priorityId = await resolvePriorityId(input.priorityId);
  if (input.dueDate !== undefined) {
    data.dueDate = input.dueDate === null ? null : dateOnlyToUtcDate(input.dueDate);
  }
  if (input.status !== undefined && input.status !== current.status) {
    data.status = input.status;
    data.position = await endOfColumn(userId, input.status);
    data.completedAt = resolveCompletedAt(
      current.status,
      input.status,
      current.completedAt,
      new Date(),
    );
  }

  await taskRepository.updateTask(id, data, input.tagIds);
  return getTask(userId, id);
}

export async function deleteTask(userId: string, id: string): Promise<void> {
  if (!(await taskRepository.deleteTask(userId, id))) {
    throw new NotFoundError(MESSAGES.taskNotFound);
  }
}

/**
 * Mueve una tarjeta del kanban (RF-51, RF-52): a la columna `status`, entre `beforeId` y
 * `afterId`. El servidor calcula la posición; el cliente solo indica las vecinas.
 */
export async function moveTask(userId: string, id: string, input: MoveTaskInput): Promise<TaskDto> {
  const current = await getTaskStateOrThrow(userId, id);
  let neighbours = await loadNeighbours(userId, id, input);

  if (needsRebalance(neighbours.before, neighbours.after)) {
    await rebalanceColumn(userId, input.status, id);
    neighbours = await loadNeighbours(userId, id, input);
  }

  await taskRepository.updateTask(id, {
    status: input.status,
    position: positionBetween(neighbours.before, neighbours.after),
    completedAt: resolveCompletedAt(current.status, input.status, current.completedAt, new Date()),
  });
  return getTask(userId, id);
}

/** Posiciones de las vecinas, validando que sean del usuario y de la columna destino. */
async function loadNeighbours(
  userId: string,
  movingId: string,
  { status, beforeId, afterId }: MoveTaskInput,
): Promise<{ before?: number; after?: number }> {
  const ids = [beforeId, afterId].filter(
    (neighbourId): neighbourId is string => Boolean(neighbourId) && neighbourId !== movingId,
  );
  const states = ids.length > 0 ? await taskRepository.findTaskStates(userId, ids) : [];
  const byId = new Map(states.map((state) => [state.id, state]));

  const positionOf = (neighbourId: string | null | undefined): number | undefined => {
    if (!neighbourId || neighbourId === movingId) return undefined;
    const state = byId.get(neighbourId);
    if (!state) throw new NotFoundError(MESSAGES.neighbourNotFound);
    if (state.status !== status) throw new ValidationError(MESSAGES.neighbourWrongColumn);
    return state.position;
  };

  const before = positionOf(beforeId);
  const after = positionOf(afterId);
  if (before !== undefined && after !== undefined && before >= after) {
    throw new ValidationError(MESSAGES.neighboursOutOfOrder);
  }
  return { before, after };
}

/** Renumera la columna con posiciones equiespaciadas, conservando el orden. */
async function rebalanceColumn(userId: string, status: TaskStatus, movingId: string) {
  const ids = await taskRepository.listColumnIds(userId, status, movingId);
  const positions = evenlySpacedPositions(ids.length);
  await taskRepository.updatePositions(
    ids.map((columnId, index) => ({ id: columnId, position: positions[index] ?? 0 })),
  );
}
