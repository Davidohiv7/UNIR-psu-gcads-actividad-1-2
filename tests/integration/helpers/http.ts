/**
 * Invoca un Route Handler de Next.js dentro del proceso, como lo haría el servidor:
 * con un `Request` real y, en las rutas dinámicas, con `params` como promesa.
 */
const BASE_URL = "http://localhost";

/**
 * Cualquier Route Handler, sea cual sea el tipo de su contexto. El parámetro `never` hace que
 * todos sean asignables (contravarianza); el contexto real se construye en `call`.
 */
type AnyRouteHandler = (request: Request, context: never) => Promise<Response>;

interface CallOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  path?: string;
  query?: Record<string, string | number | boolean>;
  body?: unknown;
  /** Cuerpo sin serializar (para probar JSON inválido). */
  rawBody?: string;
  /** Parámetros de la ruta dinámica, p. ej. `{ id }` para `/api/tasks/[id]`. */
  params?: Record<string, string>;
}

export interface CallResult<T> {
  status: number;
  body: T;
}

export async function call<T = unknown>(
  handler: AnyRouteHandler,
  { method = "GET", path = "/api/test", query, body, rawBody, params }: CallOptions = {},
): Promise<CallResult<T>> {
  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, String(value));

  const payload = rawBody ?? (body === undefined ? undefined : JSON.stringify(body));
  const request = new Request(url, {
    method,
    body: payload,
    headers: payload === undefined ? undefined : { "content-type": "application/json" },
  });

  const context = { params: Promise.resolve(params ?? {}) };
  const response = await handler(request, context as never);
  const text = await response.text();
  return { status: response.status, body: (text ? JSON.parse(text) : undefined) as T };
}
