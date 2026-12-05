"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api-client";
import { queryKeys } from "@/shared/lib/query-keys";
import type { CreateTagInput, TagDto, UpdateTagInput } from "../../domain/tag.schemas";

const TAGS_ENDPOINT = "/api/tags";

export function useTags() {
  return useQuery({
    queryKey: queryKeys.tags,
    queryFn: () => apiFetch<TagDto[]>(TAGS_ENDPOINT),
  });
}

/** Las tareas incluyen sus etiquetas: al cambiar una etiqueta se refrescan también. */
function useInvalidateAfterTagChange() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tags }),
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks }),
    ]);
}

export function useCreateTag() {
  const invalidate = useInvalidateAfterTagChange();
  return useMutation({
    mutationFn: (input: CreateTagInput) =>
      apiFetch<TagDto>(TAGS_ENDPOINT, { method: "POST", body: input }),
    onSuccess: invalidate,
  });
}

export function useUpdateTag() {
  const invalidate = useInvalidateAfterTagChange();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTagInput }) =>
      apiFetch<TagDto>(`${TAGS_ENDPOINT}/${id}`, { method: "PATCH", body: input }),
    onSuccess: invalidate,
  });
}

export function useDeleteTag() {
  const invalidate = useInvalidateAfterTagChange();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`${TAGS_ENDPOINT}/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
