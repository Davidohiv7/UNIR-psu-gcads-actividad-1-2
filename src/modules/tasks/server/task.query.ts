import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { TaskStatus } from "@/generated/prisma/enums";
import { dateOnlyToUtcDate, type DateOnly } from "@/shared/lib/date-only";
import { TaskSort, type SortOrder, type TaskFilters } from "../domain/task.schemas";

/**
 * Traduce los filtros validados a un `where` de Prisma (RF-40, RF-41). Todo el filtrado se
 * resuelve en la BD. Siempre incluye `userId`: un usuario nunca ve tareas ajenas (RF-05).
 */
export function buildTaskWhere(
  userId: string,
  filters: Omit<TaskFilters, "sort" | "order">,
  today: DateOnly,
): Prisma.TaskWhereInput {
  const where: Prisma.TaskWhereInput = { userId };

  if (filters.projectId) where.projectId = filters.projectId;
  if (filters.status) where.status = filters.status;
  if (filters.priorityId) where.priorityId = filters.priorityId;
  if (filters.tagId) where.tags = { some: { tagId: filters.tagId } };

  if (filters.overdue) {
    // Vencida: fecha anterior a hoy y no completada (RF-25). Si además se filtra por DONE,
    // el resultado es vacío, que es lo correcto.
    where.AND = [
      { dueDate: { lt: dateOnlyToUtcDate(today) } },
      { status: { not: TaskStatus.DONE } },
    ];
  }

  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  return where;
}

/**
 * Traduce el criterio de orden a un `orderBy` de Prisma (RF-42). La prioridad se ordena por
 * el valor numérico de su catálogo y las tareas sin fecha van siempre al final.
 * Se añaden criterios de desempate para que el orden sea estable entre peticiones.
 */
export function buildTaskOrderBy(
  sort: TaskSort,
  order: SortOrder,
): Prisma.TaskOrderByWithRelationInput[] {
  const tieBreakers: Prisma.TaskOrderByWithRelationInput[] = [{ createdAt: "desc" }, { id: "asc" }];

  switch (sort) {
    case TaskSort.DUE_DATE:
      return [{ dueDate: { sort: order, nulls: "last" } }, ...tieBreakers];
    case TaskSort.PRIORITY:
      return [{ priority: { value: order } }, ...tieBreakers];
    case TaskSort.POSITION:
      return [{ position: order }, ...tieBreakers];
    case TaskSort.CREATED_AT:
      return [{ createdAt: order }, { id: "asc" }];
  }
}
