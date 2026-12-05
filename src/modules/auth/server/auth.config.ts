import type { NextAuthConfig } from "next-auth";
import { ROUTES } from "@/shared/lib/routes";
import { getSessionMaxAgeSeconds } from "@/shared/server/session-policy";

/**
 * Configuración de Auth.js compartida por `auth.ts` y `proxy.ts`.
 * No incluye proveedores: el de credenciales necesita la BD y argon2, que no deben
 * cargarse en el proxy. Por eso este archivo no importa `server-only` ni la BD.
 */
export const authConfig = {
  pages: { signIn: ROUTES.login },
  session: { strategy: "jwt", maxAge: getSessionMaxAgeSeconds() },
  // La app se sirve en localhost/Docker, no en Vercel: se confía en la cabecera Host.
  trustHost: true,
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
