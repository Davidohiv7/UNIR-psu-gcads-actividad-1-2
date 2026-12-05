import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/modules/auth/server/auth.config";
import { CALLBACK_URL_PARAM, PUBLIC_ROUTES, ROUTES } from "@/shared/lib/routes";

// Instancia ligera de Auth.js: solo valida el JWT de la cookie, sin BD ni argon2.
const { auth } = NextAuth(authConfig);

/**
 * Redirecciones de navegación (RF-04): sin sesión → /login (recordando a dónde iba);
 * con sesión, las páginas públicas → /dashboard.
 * Es solo una comodidad de UX: cada endpoint vuelve a verificar la sesión (RNF-01).
 */
export default auth((request) => {
  const isLoggedIn = Boolean(request.auth?.user);
  const { pathname, search } = request.nextUrl;
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  if (isPublicRoute && isLoggedIn) {
    return NextResponse.redirect(new URL(ROUTES.dashboard, request.nextUrl));
  }
  if (!isPublicRoute && !isLoggedIn) {
    const loginUrl = new URL(ROUTES.login, request.nextUrl);
    loginUrl.searchParams.set(CALLBACK_URL_PARAM, `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
});

export const config = {
  // Todo salvo la API (protegida en cada handler), los assets de Next y el favicon.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
