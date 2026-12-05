import { requireUserId } from "@/modules/auth/server/session";
import { updateProjectSchema } from "@/modules/projects/domain/project.schemas";
import {
  deleteProject,
  getProject,
  updateProject,
} from "@/modules/projects/server/project.service";
import { json, noContent, parseBody, withErrorHandling } from "@/shared/server/http/handler";
import { readIdParam } from "@/shared/server/http/params";

type Context = RouteContext<"/api/projects/[id]">;

/** GET /api/projects/:id */
export const GET = withErrorHandling(async (_request, context: Context) => {
  const userId = await requireUserId();
  return json(await getProject(userId, await readIdParam(context)));
});

/** PATCH /api/projects/:id — RF-12. */
export const PATCH = withErrorHandling(async (request, context: Context) => {
  const userId = await requireUserId();
  const id = await readIdParam(context);
  const input = await parseBody(request, updateProjectSchema);
  return json(await updateProject(userId, id, input));
});

/** DELETE /api/projects/:id — RF-12: borra también sus tareas. */
export const DELETE = withErrorHandling(async (_request, context: Context) => {
  const userId = await requireUserId();
  await deleteProject(userId, await readIdParam(context));
  return noContent();
});
