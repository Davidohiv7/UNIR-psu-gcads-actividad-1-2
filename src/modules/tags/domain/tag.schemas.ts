import { z } from "zod";
import { hexColorSchema, patchSchema } from "@/shared/lib/schemas";

export const TAG_NAME_MAX_LENGTH = 30;

const tagFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Introduce un nombre")
    .max(TAG_NAME_MAX_LENGTH, `Máximo ${TAG_NAME_MAX_LENGTH} caracteres`),
  color: hexColorSchema,
});

/** Cuerpo de `POST /api/tags` (RF-30). */
export const createTagSchema = tagFieldsSchema;
/** Cuerpo de `PATCH /api/tags/:id` (RF-30). */
export const updateTagSchema = patchSchema(tagFieldsSchema);

export type CreateTagInput = z.output<typeof createTagSchema>;
export type UpdateTagInput = z.output<typeof updateTagSchema>;

/** Etiqueta tal como la devuelve la API. */
export interface TagDto {
  id: string;
  name: string;
  color: string;
  taskCount: number;
}
