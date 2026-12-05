import { requireUserId } from "@/modules/auth/server/session";
import { createTaskSchema, taskFiltersSchema } from "@/modules/tasks/domain/task.schemas";
import { createTask, listTasks } from "@/modules/tasks/server/task.service";
import { HttpStatus } from "@/shared/server/http/errors";
import { json, parseBody, parseQuery, withErrorHandling } from "@/shared/server/http/handler";

/**
 * GET /api/tasks — RF-40 a RF-42. Query: projectId, status, priorityId, tagId, overdue=true,
 * q, sort=dueDate|priority|createdAt|position, order=asc|desc.
 */
export const GET = withErrorHandling(async (request) => {
  const userId = await requireUserId();
  const filters = parseQuery(request, taskFiltersSchema);
  return json(await listTasks(userId, filters));
});

/** POST /api/tasks — RF-20. 404 si el proyecto, la prioridad o una etiqueta no existen. */
export const POST = withErrorHandling(async (request) => {
  const userId = await requireUserId();
  const input = await parseBody(request, createTaskSchema);
  return json(await createTask(userId, input), HttpStatus.CREATED);
});
