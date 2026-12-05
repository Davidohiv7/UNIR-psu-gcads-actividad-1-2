"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api-client";
import { queryKeys } from "@/shared/lib/query-keys";
import type { StatsDto } from "../../domain/stats.types";

/** Métricas del dashboard; se invalidan al cambiar tareas o proyectos. */
export function useStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: () => apiFetch<StatsDto>("/api/stats"),
  });
}
