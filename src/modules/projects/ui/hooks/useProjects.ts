"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api-client";
import { queryKeys } from "@/shared/lib/query-keys";
import type {
  CreateProjectInput,
  ProjectDto,
  UpdateProjectInput,
} from "../../domain/project.schemas";

const PROJECTS_ENDPOINT = "/api/projects";

export function useProjects() {
  return useQuery({
    queryKey: queryKeys.projects,
    queryFn: () => apiFetch<ProjectDto[]>(PROJECTS_ENDPOINT),
  });
}

/** Tras cambiar proyectos cambian también las tareas (proyecto embebido) y el dashboard. */
function useInvalidateAfterProjectChange() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.projects }),
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks }),
      queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
    ]);
}

export function useCreateProject() {
  const invalidate = useInvalidateAfterProjectChange();
  return useMutation({
    mutationFn: (input: CreateProjectInput) =>
      apiFetch<ProjectDto>(PROJECTS_ENDPOINT, { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateProject() {
  const invalidate = useInvalidateAfterProjectChange();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateProjectInput }) =>
      apiFetch<ProjectDto>(`${PROJECTS_ENDPOINT}/${id}`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeleteProject() {
  const invalidate = useInvalidateAfterProjectChange();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`${PROJECTS_ENDPOINT}/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
