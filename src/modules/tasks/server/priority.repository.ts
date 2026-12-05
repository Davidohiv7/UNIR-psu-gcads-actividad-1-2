import "server-only";
import { db } from "@/shared/server/db";
import type { PriorityDto } from "../domain/priority";

const prioritySelect = { id: true, value: true, label: true } as const;

/** Catálogo completo, ordenado de menor a mayor prioridad. */
export function listPriorities(): Promise<PriorityDto[]> {
  return db.priority.findMany({ select: prioritySelect, orderBy: { value: "asc" } });
}

export function findPriorityById(id: number): Promise<PriorityDto | null> {
  return db.priority.findUnique({ where: { id }, select: prioritySelect });
}

export function findPriorityByValue(value: number): Promise<PriorityDto | null> {
  return db.priority.findUnique({ where: { value }, select: prioritySelect });
}
