/**
 * Claves de caché de TanStack Query (docs/plan-implementacion.md §4).
 * Las listas filtradas cuelgan de la clave raíz para poder invalidarlas todas a la vez.
 */
export const queryKeys = {
  projects: ["projects"] as const,
  tags: ["tags"] as const,
  priorities: ["priorities"] as const,
  stats: ["stats"] as const,
  tasks: ["tasks"] as const,
  taskList: (filters: object) => ["tasks", "list", filters] as const,
};
