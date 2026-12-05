import { addDays, type DateOnly } from "@/shared/lib/date-only";
import type { CompletedPerDay } from "./stats.types";

const PERCENT = 100;

/** Porcentaje entero de completadas; 0 si no hay tareas. */
export function toPercent(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * PERCENT);
}

/**
 * La BD agrupa las completadas por día pero no devuelve los días sin completadas.
 * Esta función genera la serie continua de `days` días que termina en `today`, con 0 donde falte.
 */
export function fillMissingDays(
  rows: CompletedPerDay[],
  today: DateOnly,
  days: number,
): CompletedPerDay[] {
  const countByDate = new Map(rows.map((row) => [row.date, row.count]));
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(today, index - (days - 1));
    return { date, count: countByDate.get(date) ?? 0 };
  });
}
