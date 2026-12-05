import { z } from "zod";
import { hexColorSchema, optionalTextSchema, patchSchema } from "@/shared/lib/schemas";

export const PROJECT_NAME_MAX_LENGTH = 60;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 500;

const projectFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Introduce un nombre")
    .max(PROJECT_NAME_MAX_LENGTH, `Máximo ${PROJECT_NAME_MAX_LENGTH} caracteres`),
  description: optionalTextSchema(PROJECT_DESCRIPTION_MAX_LENGTH),
  color: hexColorSchema,
});

/** Cuerpo de `POST /api/projects` (RF-10). */
export const createProjectSchema = projectFieldsSchema;
/** Cuerpo de `PATCH /api/projects/:id` (RF-12). */
export const updateProjectSchema = patchSchema(projectFieldsSchema);

export type CreateProjectInput = z.output<typeof createProjectSchema>;
export type UpdateProjectInput = z.output<typeof updateProjectSchema>;

/** Proyecto tal como lo devuelve la API, con sus contadores (RF-11). */
export interface ProjectDto {
  id: string;
  name: string;
  description: string | null;
  color: string;
  createdAt: string;
  taskCount: number;
  doneCount: number;
}
