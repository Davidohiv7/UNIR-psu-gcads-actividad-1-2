import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api-client";

const DEFAULT_STALE_TIME_MS = 30_000;
const MAX_QUERY_RETRIES = 1;
const HTTP_UNAUTHORIZED = 401;

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === HTTP_UNAUTHORIZED;
}

/**
 * Crea el QueryClient con los valores por defecto de la aplicación.
 * `onUnauthorized` se llama si la API responde 401 (sesión caducada o usuario borrado),
 * para volver al login en lugar de dejar la pantalla en error.
 */
export function makeQueryClient(onUnauthorized: () => void): QueryClient {
  const handleError = (error: unknown) => {
    if (isUnauthorized(error)) onUnauthorized();
  };

  return new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME_MS,
        // Reintentar no arregla un 4xx (validación, 404, 401): solo se reintentan fallos de red/5xx.
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status < 500) && failureCount < MAX_QUERY_RETRIES,
        refetchOnWindowFocus: false,
      },
    },
  });
}
