import { requireUserId } from "@/modules/auth/server/session";
import { getStats } from "@/modules/stats/server/stats.service";
import { json, withErrorHandling } from "@/shared/server/http/handler";

/** GET /api/stats — RF-60 a RF-62: totales, progreso por proyecto y completadas por día. */
export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  return json(await getStats(userId));
});
