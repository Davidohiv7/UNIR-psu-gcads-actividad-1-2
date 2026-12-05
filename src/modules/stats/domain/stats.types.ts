import type { DateOnly } from "@/shared/lib/date-only";

/** Días que cubre el gráfico de completadas, incluido hoy (RF-62). */
export const COMPLETED_WINDOW_DAYS = 14;
/** "Vencen pronto": desde hoy hasta dentro de 6 días, ambos incluidos (RF-60). */
export const DUE_SOON_DAYS = 7;

export interface StatsTotals {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  overdue: number;
  dueSoon: number;
}

export interface ProjectProgress {
  id: string;
  name: string;
  color: string;
  total: number;
  done: number;
  /** Porcentaje entero de 0 a 100. */
  percent: number;
}

export interface CompletedPerDay {
  date: DateOnly;
  count: number;
}

/** Respuesta de `GET /api/stats`. */
export interface StatsDto {
  totals: StatsTotals;
  projects: ProjectProgress[];
  completedPerDay: CompletedPerDay[];
}
