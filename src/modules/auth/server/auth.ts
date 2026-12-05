import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema } from "../domain/auth.schemas";
import { authConfig } from "./auth.config";
import { verifyCredentials } from "./auth.service";

/** Auth.js completo: sesión JWT (RNF-08) y login con email y contraseña (RF-02). */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        return verifyCredentials(parsed.data);
      },
    }),
  ],
});
