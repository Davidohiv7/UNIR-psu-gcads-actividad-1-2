import { z } from "zod";

export const NAME_MAX_LENGTH = 80;
export const PASSWORD_MIN_LENGTH = 8;
/** Límite superior para no hashear entradas arbitrariamente grandes. */
export const PASSWORD_MAX_LENGTH = 128;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Introduce un email válido" }));

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Introduce tu contraseña").max(PASSWORD_MAX_LENGTH),
});

/** Cuerpo de `POST /api/auth/register`. */
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Introduce tu nombre")
    .max(NAME_MAX_LENGTH, `Máximo ${NAME_MAX_LENGTH} caracteres`),
  email: emailSchema,
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`)
    .max(PASSWORD_MAX_LENGTH, `Máximo ${PASSWORD_MAX_LENGTH} caracteres`),
});

/** Formulario de registro: añade la confirmación de contraseña, que no viaja a la API. */
export const registerFormSchema = registerSchema
  .extend({ confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Las contraseñas no coinciden",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterFormInput = z.input<typeof registerFormSchema>;

/** Usuario público: lo que la API devuelve tras registrarse. Nunca incluye el hash. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
}
