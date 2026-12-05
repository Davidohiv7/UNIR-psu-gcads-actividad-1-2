import { requireUserId } from "@/modules/auth/server/session";
import { createTagSchema } from "@/modules/tags/domain/tag.schemas";
import { createTag, listTags } from "@/modules/tags/server/tag.service";
import { HttpStatus } from "@/shared/server/http/errors";
import { json, parseBody, withErrorHandling } from "@/shared/server/http/handler";

/** GET /api/tags — RF-30: etiquetas del usuario con su número de tareas. */
export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  return json(await listTags(userId));
});

/** POST /api/tags — RF-30. 409 TAG_NAME_TAKEN si el nombre ya existe. */
export const POST = withErrorHandling(async (request) => {
  const userId = await requireUserId();
  const input = await parseBody(request, createTagSchema);
  return json(await createTag(userId, input), HttpStatus.CREATED);
});
