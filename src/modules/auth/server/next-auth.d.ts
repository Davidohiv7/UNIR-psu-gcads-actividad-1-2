import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  /** La sesión expone el id del usuario (lo añade el callback `session` de auth.config.ts). */
  interface Session {
    user: { id: string } & DefaultSession["user"];
  }
}
