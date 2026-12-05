import "server-only";
import { z } from "zod";
import { NotFoundError } from "./errors";

const idSchema = z.string().trim().min(1).max(64);

/**
 * Lee el parámetro `[id]` de la ruta. Un id con formato inválido se trata como
 * recurso inexistente (404), igual que uno que no existe o es de otro usuario.
 */
export async function readIdParam(context: { params: Promise<{ id: string }> }): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) throw new NotFoundError();
  return parsed.data;
}
