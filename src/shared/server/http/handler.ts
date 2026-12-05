import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { ErrorCode, type ApiErrorBody, type FieldErrors } from "@/shared/lib/api-types";
import { AppError, HttpStatus, ValidationError } from "./errors";

const INTERNAL_ERROR_MESSAGE = "Error interno del servidor";
const INVALID_JSON_MESSAGE = "El cuerpo de la petición no es un JSON válido";
const FORM_ERRORS_KEY = "_form";

type RouteHandler<TContext> = (request: Request, context: TContext) => Promise<Response>;

function errorResponse(error: AppError): Response {
  const body: ApiErrorBody = {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details && { details: error.details }),
    },
  };
  return Response.json(body, { status: error.status });
}

/** Convierte un ZodError en errores por campo. Los errores sin ruta se agrupan bajo `_form`. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const { formErrors, fieldErrors } = z.flattenError(error);
  const details: FieldErrors = {};
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) details[field] = messages;
  }
  if (formErrors.length > 0) details[FORM_ERRORS_KEY] = formErrors;
  return details;
}

/**
 * Envuelve un Route Handler: traduce las excepciones a respuestas con el formato de error de la API.
 * Los errores no controlados se registran y se responden como 500 sin exponer detalles.
 */
export function withErrorHandling<TContext>(
  handler: RouteHandler<TContext>,
): RouteHandler<TContext> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Errores internos de Next.js (p. ej. la señal de "ruta dinámica" al leer la sesión
      // durante el prerender del build, o redirect/notFound): deben llegar a Next, no a la API.
      unstable_rethrow(error);
      if (error instanceof AppError) return errorResponse(error);
      if (error instanceof z.ZodError) {
        return errorResponse(new ValidationError(undefined, toFieldErrors(error)));
      }
      console.error("[api] Error no controlado", error);
      return errorResponse(
        new AppError(
          ErrorCode.INTERNAL_ERROR,
          HttpStatus.INTERNAL_SERVER_ERROR,
          INTERNAL_ERROR_MESSAGE,
        ),
      );
    }
  };
}

/** Lee y valida el cuerpo JSON. Lanza ValidationError si no es JSON o no cumple el esquema. */
export async function parseBody<TSchema extends z.ZodType>(
  request: Request,
  schema: TSchema,
): Promise<z.output<TSchema>> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new ValidationError(INVALID_JSON_MESSAGE);
  }
  return parseWith(schema, payload);
}

/** Valida los query params de la URL. Cada parámetro se toma con su primer valor. */
export function parseQuery<TSchema extends z.ZodType>(
  request: Request,
  schema: TSchema,
): z.output<TSchema> {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  return parseWith(schema, params);
}

function parseWith<TSchema extends z.ZodType>(schema: TSchema, input: unknown): z.output<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) throw new ValidationError(undefined, toFieldErrors(result.error));
  return result.data;
}

/** Respuesta JSON con estado explícito (por defecto 200). */
export function json<T>(data: T, status: HttpStatus = HttpStatus.OK): Response {
  return Response.json(data, { status });
}

export function noContent(): Response {
  return new Response(null, { status: HttpStatus.NO_CONTENT });
}
