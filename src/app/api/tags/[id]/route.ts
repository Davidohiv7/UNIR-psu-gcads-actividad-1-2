import { requireUserId } from "@/modules/auth/server/session";
import { updateTagSchema } from "@/modules/tags/domain/tag.schemas";
import { deleteTag, updateTag } from "@/modules/tags/server/tag.service";
import { json, noContent, parseBody, withErrorHandling } from "@/shared/server/http/handler";
import { readIdParam } from "@/shared/server/http/params";

type Context = RouteContext<"/api/tags/[id]">;

/** PATCH /api/tags/:id — RF-30. */
export const PATCH = withErrorHandling(async (request, context: Context) => {
  const userId = await requireUserId();
  const id = await readIdParam(context);
  const input = await parseBody(request, updateTagSchema);
  return json(await updateTag(userId, id, input));
});

/** DELETE /api/tags/:id — RF-30: la etiqueta desaparece de sus tareas. */
export const DELETE = withErrorHandling(async (_request, context: Context) => {
  const userId = await requireUserId();
  await deleteTag(userId, await readIdParam(context));
  return noContent();
});
