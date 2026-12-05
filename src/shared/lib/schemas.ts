import { z } from "zod";

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const EMPTY_PATCH_MESSAGE = "Indica al menos un campo a modificar";

/** Color en hexadecimal (#rrggbb), normalizado a minúsculas. */
export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_PATTERN, "Color inválido (formato #rrggbb)")
  .transform((value) => value.toLowerCase());

/** Texto opcional: vacío o solo espacios se guarda como `null`. */
export function optionalTextSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `Máximo ${maxLength} caracteres`)
    .nullish()
    .transform((value) => (value ? value : null));
}

/** Esquema de PATCH: todos los campos opcionales, pero al menos uno presente. */
export function patchSchema<TShape extends z.ZodRawShape>(schema: z.ZodObject<TShape>) {
  return schema
    .partial()
    .refine((data) => Object.values(data).some((value) => value !== undefined), {
      error: EMPTY_PATCH_MESSAGE,
    });
}
