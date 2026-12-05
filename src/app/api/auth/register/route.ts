import { registerSchema } from "@/modules/auth/domain/auth.schemas";
import { register } from "@/modules/auth/server/auth.service";
import { HttpStatus } from "@/shared/server/http/errors";
import { json, parseBody, withErrorHandling } from "@/shared/server/http/handler";

/** POST /api/auth/register — RF-01. Respuestas: 201, 400 VALIDATION_ERROR, 409 EMAIL_TAKEN. */
export const POST = withErrorHandling(async (request) => {
  const input = await parseBody(request, registerSchema);
  const user = await register(input);
  return json(user, HttpStatus.CREATED);
});
