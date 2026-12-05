/**
 * Fechas sin hora ("YYYY-MM-DD"), como `dueDate`. En la BD se guardan como `DATE`; en JS se
 * representan como un `Date` a medianoche UTC. "Hoy" es el día local del proceso (decisión 1:
 * zona horaria del servidor).
 */
export type DateOnly = string;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DATE_ONLY_LENGTH = 10;

export function isDateOnly(value: string): value is DateOnly {
  if (!DATE_ONLY_PATTERN.test(value)) return false;
  const date = dateOnlyToUtcDate(value);
  // Rechaza fechas imposibles (2026-02-30) que Date normalizaría a otro día.
  return !Number.isNaN(date.getTime()) && utcDateToDateOnly(date) === value;
}

export function dateOnlyToUtcDate(value: DateOnly): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function utcDateToDateOnly(date: Date): DateOnly {
  return date.toISOString().slice(0, DATE_ONLY_LENGTH);
}

/** Día local de `now` (zona horaria del proceso) como fecha sin hora. */
export function localDateOnly(now: Date = new Date()): DateOnly {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function addDays(value: DateOnly, days: number): DateOnly {
  const date = dateOnlyToUtcDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return utcDateToDateOnly(date);
}
