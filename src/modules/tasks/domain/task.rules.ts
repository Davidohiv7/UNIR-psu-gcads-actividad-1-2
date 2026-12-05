import { TaskStatus } from "@/generated/prisma/enums";
import type { DateOnly } from "@/shared/lib/date-only";

/**
 * Valor de `completedAt` tras un cambio de estado (RF-24): se fija al entrar en DONE,
 * se conserva si ya estaba en DONE y se borra al salir.
 */
export function resolveCompletedAt(
  previousStatus: TaskStatus,
  nextStatus: TaskStatus,
  previousCompletedAt: Date | null,
  now: Date,
): Date | null {
  if (nextStatus !== TaskStatus.DONE) return null;
  if (previousStatus === TaskStatus.DONE) return previousCompletedAt ?? now;
  return now;
}

/**
 * Una tarea está vencida si su fecha límite es anterior a hoy y no está completada (RF-25).
 * Vencer hoy no es estar vencida. Las fechas sin hora se comparan como texto (YYYY-MM-DD).
 * Se usa para marcar la tarea en la UI; el filtro "vencidas" se resuelve en la BD.
 */
export function isOverdue(
  task: { dueDate: DateOnly | null; status: TaskStatus },
  today: DateOnly,
): boolean {
  return task.dueDate !== null && task.status !== TaskStatus.DONE && task.dueDate < today;
}
