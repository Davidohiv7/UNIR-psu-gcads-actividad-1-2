import "server-only";
import { TaskStatus } from "@/generated/prisma/enums";
import { addDays, localDateOnly } from "@/shared/lib/date-only";
import { fillMissingDays, toPercent } from "../domain/stats.calc";
import {
  COMPLETED_WINDOW_DAYS,
  DUE_SOON_DAYS,
  type ProjectProgress,
  type StatsDto,
} from "../domain/stats.types";
import * as statsRepository from "./stats.repository";

/** Zona horaria IANA del proceso (TZ o la del sistema), la misma que define "hoy". */
function serverTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Medianoche local del primer día de la ventana del gráfico, como instante. */
function windowStart(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (COMPLETED_WINDOW_DAYS - 1));
}

/** Métricas del dashboard (RF-60 a RF-62). Conteos y agrupaciones se hacen en la BD. */
export async function getStats(userId: string): Promise<StatsDto> {
  const now = new Date();
  const today = localDateOnly(now);

  const [byStatus, overdue, dueSoon, projectCounts, completedRows] = await Promise.all([
    statsRepository.countTasksByStatus(userId),
    statsRepository.countOpenTasksDueBetween(userId, { to: today }),
    statsRepository.countOpenTasksDueBetween(userId, {
      from: today,
      to: addDays(today, DUE_SOON_DAYS),
    }),
    statsRepository.projectTaskCounts(userId),
    statsRepository.completedPerDay(userId, windowStart(now), serverTimeZone()),
  ]);

  const todo = byStatus.get(TaskStatus.TODO) ?? 0;
  const inProgress = byStatus.get(TaskStatus.IN_PROGRESS) ?? 0;
  const done = byStatus.get(TaskStatus.DONE) ?? 0;

  const totalsByProject = new Map<string, { total: number; done: number }>();
  for (const group of projectCounts.groups) {
    const entry = totalsByProject.get(group.projectId) ?? { total: 0, done: 0 };
    entry.total += group._count._all;
    if (group.status === TaskStatus.DONE) entry.done += group._count._all;
    totalsByProject.set(group.projectId, entry);
  }
  const projects: ProjectProgress[] = projectCounts.projects.map((project) => {
    const counts = totalsByProject.get(project.id) ?? { total: 0, done: 0 };
    return { ...project, ...counts, percent: toPercent(counts.done, counts.total) };
  });

  return {
    totals: { total: todo + inProgress + done, todo, inProgress, done, overdue, dueSoon },
    projects,
    completedPerDay: fillMissingDays(completedRows, today, COMPLETED_WINDOW_DAYS),
  };
}
