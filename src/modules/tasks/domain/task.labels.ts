import { TaskStatus } from "@/generated/prisma/enums";
import { SortOrder, TaskSort } from "./task.schemas";

/** Textos visibles de los estados (las prioridades vienen del catálogo en BD). */
export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: "Por hacer",
  [TaskStatus.IN_PROGRESS]: "En progreso",
  [TaskStatus.DONE]: "Hecha",
};

/** Orden de las columnas y de los estados en los selectores. */
export const TASK_STATUS_ORDER: readonly TaskStatus[] = [
  TaskStatus.TODO,
  TaskStatus.IN_PROGRESS,
  TaskStatus.DONE,
];

export const TASK_SORT_LABEL: Record<TaskSort, string> = {
  [TaskSort.CREATED_AT]: "Fecha de creación",
  [TaskSort.DUE_DATE]: "Fecha límite",
  [TaskSort.PRIORITY]: "Prioridad",
  [TaskSort.POSITION]: "Orden del tablero",
};

export const SORT_ORDER_LABEL: Record<SortOrder, string> = {
  [SortOrder.ASC]: "Ascendente",
  [SortOrder.DESC]: "Descendente",
};
