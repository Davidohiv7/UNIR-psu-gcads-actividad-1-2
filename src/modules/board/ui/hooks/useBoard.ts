"use client";

import { useMutation, useQueries } from "@tanstack/react-query";
import type { TaskStatus } from "@/generated/prisma/enums";
import { TASK_STATUS_ORDER } from "@/modules/tasks/domain/task.labels";
import { SortOrder, TaskSort, type TaskFilters } from "@/modules/tasks/domain/task.schemas";
import type { TaskDto } from "@/modules/tasks/domain/task.types";
import { fetchTasks, useInvalidateAfterTaskChange } from "@/modules/tasks/ui/hooks/useTasks";
import { apiFetch } from "@/shared/lib/api-client";
import { queryKeys } from "@/shared/lib/query-keys";
import type { BoardColumns } from "../../domain/board";

/** Filtros de una columna: su estado, el proyecto elegido y el orden del tablero (RF-50). */
function columnFilters(status: TaskStatus, projectId: string | undefined): TaskFilters {
  return { status, projectId, sort: TaskSort.POSITION, order: SortOrder.ASC };
}

/**
 * Una consulta por columna: el filtrado por estado y el orden por `position` los hace la BD.
 * Devuelve las columnas cuando las tres han cargado.
 */
export function useBoardColumns(projectId: string | undefined) {
  // `combine` une las tres consultas en un resultado estable (TanStack lo memoriza).
  return useQueries({
    queries: TASK_STATUS_ORDER.map((status) => {
      const filters = columnFilters(status, projectId);
      return { queryKey: queryKeys.taskList(filters), queryFn: () => fetchTasks(filters) };
    }),
    combine: (results) => ({
      columns: results.every((result) => result.data)
        ? (Object.fromEntries(
            TASK_STATUS_ORDER.map((status, index) => [status, results[index]?.data ?? []]),
          ) as BoardColumns<TaskDto>)
        : undefined,
      isPending: results.some((result) => result.isPending),
      isError: results.some((result) => result.isError),
      refetch: () => Promise.all(results.map((result) => result.refetch())),
    }),
  });
}

export interface MoveTaskVariables {
  id: string;
  status: TaskStatus;
  beforeId: string | null;
  afterId: string | null;
}

/** `PATCH /api/tasks/:id/move` (RF-51, RF-52). Al terminar se refrescan las listas afectadas. */
export function useMoveTask() {
  const invalidate = useInvalidateAfterTaskChange();
  return useMutation({
    mutationFn: ({ id, ...body }: MoveTaskVariables) =>
      apiFetch<TaskDto>(`/api/tasks/${id}/move`, { method: "PATCH", body }),
    onSettled: invalidate,
  });
}
