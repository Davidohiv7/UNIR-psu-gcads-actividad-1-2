import { dateOnlyToUtcDate, type DateOnly } from "./date-only";

const LOCALE = "es-ES";

const dateOnlyFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  // Una fecha sin hora se guarda a medianoche UTC: se formatea en UTC para no cambiar de día.
  timeZone: "UTC",
});

const dayMonthFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2026-12-05" → "5 dic 2026". */
export function formatDateOnly(value: DateOnly): string {
  return dateOnlyFormatter.format(dateOnlyToUtcDate(value));
}

/** "2026-12-05" → "5 dic" (ejes de gráficos). */
export function formatDayMonth(value: DateOnly): string {
  return dayMonthFormatter.format(dateOnlyToUtcDate(value));
}

/** Pluraliza un sustantivo regular en español: 1 tarea, 3 tareas. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
