"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  DEFAULT_TASK_FILTERS,
  parseTaskFilters,
  serializeTaskFilters,
} from "../../domain/task.filters";
import type { TaskFilters } from "../../domain/task.schemas";

/**
 * Filtros de la lista de tareas sincronizados con la URL (RF-43): la URL es la fuente de verdad,
 * así la vista se puede recargar, compartir o volver atrás con el navegador.
 */
export function useTaskFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo(() => parseTaskFilters(searchParams), [searchParams]);

  const replaceFilters = useCallback(
    (next: TaskFilters) => {
      const query = serializeTaskFilters(next).toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const setFilters = useCallback(
    (patch: Partial<TaskFilters>) => replaceFilters({ ...filters, ...patch }),
    [filters, replaceFilters],
  );

  /** Quita los filtros pero conserva el orden elegido. */
  const clearFilters = useCallback(
    () => replaceFilters({ ...DEFAULT_TASK_FILTERS, sort: filters.sort, order: filters.order }),
    [filters.order, filters.sort, replaceFilters],
  );

  return { filters, setFilters, clearFilters };
}
