import { z } from "zod";
import { TaskStatus } from "@/generated/prisma/enums";
import { isDateOnly } from "@/shared/lib/date-only";
import { optionalTextSchema, patchSchema } from "@/shared/lib/schemas";

export const TASK_TITLE_MAX_LENGTH = 200;
export const TASK_DESCRIPTION_MAX_LENGTH = 2000;
export const TASK_MAX_TAGS = 20;
export const TASK_SEARCH_MAX_LENGTH = 100;

/** Criterios de ordenación de la lista (RF-42). `position` es el orden del kanban. */
export const TaskSort = {
  DUE_DATE: "dueDate",
  PRIORITY: "priority",
  CREATED_AT: "createdAt",
  POSITION: "position",
} as const;
export type TaskSort = (typeof TaskSort)[keyof typeof TaskSort];

export const SortOrder = { ASC: "asc", DESC: "desc" } as const;
export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

export const DEFAULT_TASK_SORT: TaskSort = TaskSort.CREATED_AT;
export const DEFAULT_SORT_ORDER: SortOrder = SortOrder.DESC;

const idSchema = z.string().trim().min(1).max(64);
const statusSchema = z.enum(TaskStatus, { error: "Estado inválido" });

/** Fecha sin hora (YYYY-MM-DD) o null para quitarla. */
const dueDateSchema = z
  .string()
  .refine(isDateOnly, "Fecha inválida (formato YYYY-MM-DD)")
  .nullable();

const tagIdsSchema = z
  .array(idSchema)
  .max(TASK_MAX_TAGS, `Máximo ${TASK_MAX_TAGS} etiquetas`)
  .transform((ids) => [...new Set(ids)]);

const taskFieldsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Introduce un título")
    .max(TASK_TITLE_MAX_LENGTH, `Máximo ${TASK_TITLE_MAX_LENGTH} caracteres`),
  description: optionalTextSchema(TASK_DESCRIPTION_MAX_LENGTH),
  projectId: idSchema,
  status: statusSchema,
  priorityId: z.int().positive(),
  dueDate: dueDateSchema,
  tagIds: tagIdsSchema,
});

/** Cuerpo de `POST /api/tasks` (RF-20). Solo título y proyecto son obligatorios. */
export const createTaskSchema = taskFieldsSchema
  .partial()
  .required({ title: true, projectId: true });

/** Cuerpo de `PATCH /api/tasks/:id` (RF-23). `tagIds` reemplaza el conjunto completo. */
export const updateTaskSchema = patchSchema(taskFieldsSchema);

/** Cuerpo de `PATCH /api/tasks/:id/move` (RF-51, RF-52): columna destino y vecinas. */
export const moveTaskSchema = z.object({
  status: statusSchema,
  beforeId: idSchema.nullish(),
  afterId: idSchema.nullish(),
});

/** Query de `GET /api/tasks` (RF-40 a RF-42). Llega como texto desde la URL. */
export const taskFiltersSchema = z.object({
  projectId: idSchema.optional(),
  status: statusSchema.optional(),
  priorityId: z.coerce.number().int().positive().optional(),
  tagId: idSchema.optional(),
  overdue: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
  q: z.string().trim().max(TASK_SEARCH_MAX_LENGTH).optional(),
  sort: z.enum(TaskSort, { error: "Criterio de orden inválido" }).default(DEFAULT_TASK_SORT),
  order: z.enum(SortOrder, { error: "El orden debe ser asc o desc" }).default(DEFAULT_SORT_ORDER),
});

export type CreateTaskInput = z.output<typeof createTaskSchema>;
export type UpdateTaskInput = z.output<typeof updateTaskSchema>;
export type MoveTaskInput = z.output<typeof moveTaskSchema>;
export type TaskFilters = z.output<typeof taskFiltersSchema>;
