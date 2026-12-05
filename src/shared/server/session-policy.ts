import { z } from "zod";

/**
 * Duración de la sesión (RNF-08). Este módulo no importa `server-only` porque también lo usa
 * `proxy.ts` a través de la configuración de Auth.js.
 */
export const DEFAULT_SESSION_MAX_AGE_HOURS = 8;
const SECONDS_PER_HOUR = 60 * 60;

export const sessionMaxAgeHoursSchema = z.coerce
  .number()
  .int()
  .positive()
  .default(DEFAULT_SESSION_MAX_AGE_HOURS);

export function getSessionMaxAgeSeconds(): number {
  return sessionMaxAgeHoursSchema.parse(process.env.SESSION_MAX_AGE_HOURS) * SECONDS_PER_HOUR;
}
