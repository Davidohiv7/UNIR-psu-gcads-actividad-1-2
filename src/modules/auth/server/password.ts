import "server-only";
import { argon2id, hash, verify } from "argon2";

/** Parámetros de Argon2id: configuración mínima recomendada por OWASP (19 MiB, 2 iteraciones). */
const ARGON2_OPTIONS = {
  type: argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  return verify(passwordHash, password);
}
