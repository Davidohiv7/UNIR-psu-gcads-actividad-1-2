import "server-only";
import { z } from "zod";
import { sessionMaxAgeHoursSchema } from "./session-policy";

const MIN_AUTH_SECRET_LENGTH = 32;
const POSTGRES_PROTOCOLS = ["postgres:", "postgresql:"];

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url().refine((value) => POSTGRES_PROTOCOLS.includes(new URL(value).protocol), {
    message: "Debe ser una URL de PostgreSQL (postgresql://...)",
  }),
  AUTH_SECRET: z
    .string()
    .min(MIN_AUTH_SECRET_LENGTH, `Debe tener al menos ${MIN_AUTH_SECRET_LENGTH} caracteres`),
  SESSION_MAX_AGE_HOURS: sessionMaxAgeHoursSchema,
});

export type Env = z.infer<typeof envSchema>;

/** Valida un conjunto de variables de entorno. Lanza un error legible con todas las variables inválidas. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Variables de entorno inválidas (revisa .env, ver .env.example):\n${problems}`);
  }
  return result.data;
}

let cachedEnv: Env | undefined;

/** Variables de entorno validadas; se validan la primera vez que se piden. */
export function getEnv(): Env {
  cachedEnv ??= parseEnv(process.env);
  return cachedEnv;
}
