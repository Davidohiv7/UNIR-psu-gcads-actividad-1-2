import { requireUserId } from "@/modules/auth/server/session";
import { listPriorities } from "@/modules/tasks/server/priority.repository";
import { json, withErrorHandling } from "@/shared/server/http/handler";

/** GET /api/priorities — RF-22: catálogo de prioridades ordenado por `value`. */
export const GET = withErrorHandling(async () => {
  await requireUserId();
  return json(await listPriorities());
});
