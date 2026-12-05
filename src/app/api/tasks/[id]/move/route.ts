import { requireUserId } from "@/modules/auth/server/session";
import { moveTaskSchema } from "@/modules/tasks/domain/task.schemas";
import { moveTask } from "@/modules/tasks/server/task.service";
import { json, parseBody, withErrorHandling } from "@/shared/server/http/handler";
import { readIdParam } from "@/shared/server/http/params";

/**
 * PATCH /api/tasks/:id/move — RF-51, RF-52. Cuerpo: `{ status, beforeId?, afterId? }`,
 * las tarjetas entre las que queda en la columna destino. El servidor calcula la posición.
 */
export const PATCH = withErrorHandling(
  async (request, context: RouteContext<"/api/tasks/[id]/move">) => {
    const userId = await requireUserId();
    const id = await readIdParam(context);
    const input = await parseBody(request, moveTaskSchema);
    return json(await moveTask(userId, id, input));
  },
);
