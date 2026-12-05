import "server-only";
import { UnauthorizedError } from "@/shared/server/http/errors";
import { auth } from "./auth";
import { userExists } from "./user.repository";

/**
 * Devuelve el id del usuario autenticado o lanza UnauthorizedError (401).
 * Todos los endpoints la llaman: la autorización no depende solo del proxy (RNF-01).
 * También comprueba que el usuario siga existiendo: un JWT válido de un usuario borrado
 * (p. ej. tras volver a ejecutar el seed) no da acceso.
 */
export async function requireUserId(): Promise<string> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || !(await userExists(userId))) throw new UnauthorizedError();
  return userId;
}
