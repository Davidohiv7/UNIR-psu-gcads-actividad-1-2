"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api-client";
import { queryKeys } from "@/shared/lib/query-keys";
import type { PriorityDto } from "../../domain/priority";
import { serializeTaskFilters } from "../../domain/task.filters";
import type { CreateTaskInput, TaskFilters, UpdateTaskInput } from "../../domain/task.schemas";
import type { TaskDto } from "../../domain/task.types";

const TASKS_ENDPOINT = "/api/tasks";
const PRIORITIES_ENDPOINT = "/api/priorities";

/** Petición de la lista filtrada; los filtros se resuelven en la BD (RF-40 a RF-42). */
export function fetchTasks(filters: TaskFilters): Promise<TaskDto[]> {
  const query = serializeTaskFilters(filters).toString();
  return apiFetch<TaskDto[]>(query ? `${TASKS_ENDPOINT}?${query}` : TASKS_ENDPOINT);
}

export function useTasks(filters: TaskFilters) {
  return useQuery({
    queryKey: queryKeys.taskList(filters),
    queryFn: () => fetchTasks(filters),
    // Al cambiar de filtro se mantiene la lista anterior mientras llega la nueva (sin parpadeo).
    placeholderData: (previous) => previous,
  });
}

/** Catálogo de prioridades: no cambia durante la sesión, se pide una vez. */
export function usePriorities() {
  return useQuery({
    queryKey: queryKeys.priorities,
    queryFn: () => apiFetch<PriorityDto[]>(PRIORITIES_ENDPOINT),
    staleTime: Infinity,
  });
}

/** Una tarea afecta a las listas, a los contadores de proyectos y etiquetas y al dashboard. */
export function useInvalidateAfterTaskChange() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks }),
      queryClient.invalidateQueries({ queryKey: queryKeys.projects }),
      queryClient.invalidateQueries({ queryKey: queryKeys.tags }),
      queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
    ]);
}

export function useCreateTask() {
  const invalidate = useInvalidateAfterTaskChange();
  return useMutation({
    mutationFn: (input: CreateTaskInput) =>
      apiFetch<TaskDto>(TASKS_ENDPOINT, { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateTask() {
  const invalidate = useInvalidateAfterTaskChange();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      apiFetch<TaskDto>(`${TASKS_ENDPOINT}/${id}`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeleteTask() {
  const invalidate = useInvalidateAfterTaskChange();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`${TASKS_ENDPOINT}/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
