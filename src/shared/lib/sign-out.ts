import { signOut } from "next-auth/react";
import { ROUTES } from "./routes";

/**
 * Cierra la sesión y vuelve al login con una ruta relativa.
 *
 * No se usa la redirección de Auth.js (`signOut({ redirectTo })`): construye una URL absoluta
 * con la dirección en la que escucha el servidor (p. ej. `http://0.0.0.0:3000`), que no coincide
 * con la que ve el navegador cuando hay un mapeo de puertos (Docker `3001:3000`) o un proxy.
 * Navegar a una ruta relativa conserva siempre el host y el puerto del navegador.
 * La recarga completa limpia además la caché de TanStack Query del usuario anterior.
 */
export async function signOutToLogin(): Promise<void> {
  await signOut({ redirect: false });
  window.location.assign(ROUTES.login);
}
