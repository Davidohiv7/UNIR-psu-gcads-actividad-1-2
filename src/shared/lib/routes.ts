/** Rutas de la aplicación. Única fuente de verdad para enlaces y redirecciones. */
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  dashboard: "/dashboard",
  tasks: "/tasks",
  board: "/board",
  projects: "/projects",
  tags: "/tags",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

/** Páginas accesibles sin sesión. Con sesión, redirigen al dashboard. */
export const PUBLIC_ROUTES: readonly string[] = [ROUTES.login, ROUTES.register];

/** Ruta a la que se vuelve tras iniciar sesión si no hay `callbackUrl`. */
export const DEFAULT_AUTHENTICATED_ROUTE = ROUTES.dashboard;

/** Parámetro de query con la ruta a la que volver tras iniciar sesión. */
export const CALLBACK_URL_PARAM = "callbackUrl";

/**
 * Devuelve `callbackUrl` solo si es una ruta interna de la aplicación; si no, la ruta por defecto.
 * Evita redirecciones abiertas a otros dominios (`//evil.com`, `https://...`).
 */
export function safeCallbackUrl(callbackUrl: string | null | undefined): string {
  if (!callbackUrl || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//")) {
    return DEFAULT_AUTHENTICATED_ROUTE;
  }
  if (callbackUrl.startsWith("/\\") || PUBLIC_ROUTES.includes(callbackUrl.split("?")[0] ?? "")) {
    return DEFAULT_AUTHENTICATED_ROUTE;
  }
  return callbackUrl;
}
