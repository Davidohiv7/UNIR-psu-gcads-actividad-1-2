import {
  DEFAULT_SORT_ORDER,
  DEFAULT_TASK_SORT,
  taskFiltersSchema,
  type TaskFilters,
} from "./task.schemas";

/** Filtros por defecto: sin filtros, orden por fecha de creación descendente. */
export const DEFAULT_TASK_FILTERS: TaskFilters = {
  sort: DEFAULT_TASK_SORT,
  order: DEFAULT_SORT_ORDER,
};

/**
 * Lee los filtros de la query de la URL (RF-43). Si algún parámetro es inválido (URL editada
 * a mano o enlace antiguo) se descarta solo ese parámetro, no todos.
 */
export function parseTaskFilters(params: URLSearchParams): TaskFilters {
  const entries = Object.fromEntries(params);
  const parsed = taskFiltersSchema.safeParse(entries);
  if (parsed.success) return parsed.data;

  const invalidKeys = new Set(parsed.error.issues.map((issue) => String(issue.path[0])));
  const validEntries = Object.fromEntries(
    Object.entries(entries).filter(([key]) => !invalidKeys.has(key)),
  );
  return taskFiltersSchema.safeParse(validEntries).data ?? DEFAULT_TASK_FILTERS;
}

/**
 * Convierte los filtros en query string, omitiendo los vacíos y los valores por defecto para
 * que la URL sea corta y legible. Se usa tanto para la URL de la página como para la API.
 */
export function serializeTaskFilters(filters: Partial<TaskFilters>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "" || value === false) continue;
    if (key === "sort" && value === DEFAULT_TASK_SORT) continue;
    if (key === "order" && value === DEFAULT_SORT_ORDER) continue;
    params.set(key, String(value));
  }
  return params;
}

/** Número de filtros activos (sin contar el orden), para mostrar "Limpiar filtros". */
export function countActiveFilters(filters: TaskFilters): number {
  const { sort: _sort, order: _order, ...criteria } = filters;
  return Object.values(criteria).filter(
    (value) => value !== undefined && value !== false && value !== "",
  ).length;
}
