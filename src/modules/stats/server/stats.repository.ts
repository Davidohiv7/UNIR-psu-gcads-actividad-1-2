import "server-only";
import { TaskStatus } from "@/generated/prisma/enums";
import { dateOnlyToUtcDate, type DateOnly } from "@/shared/lib/date-only";
import { db } from "@/shared/server/db";
import type { CompletedPerDay } from "../domain/stats.types";

/** Número de tareas por estado (GROUP BY status). */
export async function countTasksByStatus(userId: string): Promise<Map<TaskStatus, number>> {
  const groups = await db.task.groupBy({
    by: ["status"],
    where: { userId },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.status, group._count._all]));
}

/** Tareas no completadas con fecha límite en [from, to). */
export function countOpenTasksDueBetween(
  userId: string,
  range: { from?: DateOnly; to: DateOnly },
): Promise<number> {
  return db.task.count({
    where: {
      userId,
      status: { not: TaskStatus.DONE },
      dueDate: {
        ...(range.from && { gte: dateOnlyToUtcDate(range.from) }),
        lt: dateOnlyToUtcDate(range.to),
      },
    },
  });
}

/** Proyectos con sus tareas totales y completadas (GROUP BY proyecto y estado). */
export async function projectTaskCounts(userId: string) {
  const [projects, groups] = await Promise.all([
    db.project.findMany({
      where: { userId },
      select: { id: true, name: true, color: true },
      orderBy: [{ createdAt: "asc" }, { name: "asc" }],
    }),
    db.task.groupBy({ by: ["projectId", "status"], where: { userId }, _count: { _all: true } }),
  ]);
  return { projects, groups };
}

/**
 * Tareas completadas por día local desde `since`, agrupadas en SQL. `completedAt` se guarda
 * en UTC; `AT TIME ZONE` lo pasa a la zona del servidor (decisión 1) antes de agrupar,
 * respetando los cambios de horario. Los días sin completadas no aparecen.
 */
export function completedPerDay(
  userId: string,
  since: Date,
  timeZone: string,
): Promise<CompletedPerDay[]> {
  return db.$queryRaw<CompletedPerDay[]>`
    SELECT to_char(("completedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${timeZone}, 'YYYY-MM-DD') AS "date",
           COUNT(*)::int AS "count"
    FROM "Task"
    WHERE "userId" = ${userId}
      AND "completedAt" IS NOT NULL
      AND ("completedAt" AT TIME ZONE 'UTC') >= ${since}
    GROUP BY 1
    ORDER BY 1`;
}
