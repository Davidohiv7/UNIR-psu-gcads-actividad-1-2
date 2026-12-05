import { ErrorCode, type ApiErrorBody, type FieldErrors } from "./api-types";

const HTTP_NO_CONTENT = 204;
const GENERIC_ERROR_MESSAGE = "No se pudo completar la operación. Inténtalo de nuevo.";

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

/** Error de la API tal como lo recibe el cliente (RNF-02). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: FieldErrors,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as ApiErrorBody).error?.code === "string"
  );
}

/** `fetch` tipado contra la API propia. Lanza ApiError si la respuesta no es 2xx. */
export async function apiFetch<T>(
  path: string,
  options: { method?: HttpMethod; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers: options.body === undefined ? undefined : { "content-type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === HTTP_NO_CONTENT) return undefined as T;

  const payload: unknown = await response.json().catch(() => undefined);
  if (response.ok) return payload as T;

  if (isApiErrorBody(payload)) {
    const { code, message, details } = payload.error;
    throw new ApiError(response.status, code, message, details);
  }
  throw new ApiError(response.status, ErrorCode.INTERNAL_ERROR, GENERIC_ERROR_MESSAGE);
}
