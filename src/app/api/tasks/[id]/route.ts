import { requireUserId } from "@/modules/auth/server/session";
import { updateTaskSchema } from "@/modules/tasks/domain/task.schemas";
import { deleteTask, getTask, updateTask } from "@/modules/tasks/server/task.service";
import { json, noContent, parseBody, withErrorHandling } from "@/shared/server/http/handler";
import { readIdParam } from "@/shared/server/http/params";

type Context = RouteContext<"/api/tasks/[id]">;

/** GET /api/tasks/:id */
export const GET = withErrorHandling(async (_request, context: Context) => {
  const userId = await requireUserId();
  return json(await getTask(userId, await readIdParam(context)));
});

/** PATCH /api/tasks/:id — RF-23, RF-24. `tagIds` reemplaza el conjunto de etiquetas. */
export const PATCH = withErrorHandling(async (request, context: Context) => {
  const userId = await requireUserId();
  const id = await readIdParam(context);
  const input = await parseBody(request, updateTaskSchema);
  return json(await updateTask(userId, id, input));
});

/** DELETE /api/tasks/:id — RF-23. */
export const DELETE = withErrorHandling(async (_request, context: Context) => {
  const userId = await requireUserId();
  await deleteTask(userId, await readIdParam(context));
  return noContent();
});
