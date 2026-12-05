import { requireUserId } from "@/modules/auth/server/session";
import { createProjectSchema } from "@/modules/projects/domain/project.schemas";
import { createProject, listProjects } from "@/modules/projects/server/project.service";
import { HttpStatus } from "@/shared/server/http/errors";
import { json, parseBody, withErrorHandling } from "@/shared/server/http/handler";

/** GET /api/projects — RF-11: proyectos del usuario con sus contadores. */
export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  return json(await listProjects(userId));
});

/** POST /api/projects — RF-10. 409 PROJECT_NAME_TAKEN si el nombre ya existe. */
export const POST = withErrorHandling(async (request) => {
  const userId = await requireUserId();
  const input = await parseBody(request, createProjectSchema);
  return json(await createProject(userId, input), HttpStatus.CREATED);
});
