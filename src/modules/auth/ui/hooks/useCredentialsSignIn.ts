"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import type { LoginInput } from "../../domain/auth.schemas";

const CREDENTIALS_PROVIDER_ID = "credentials";

/**
 * Inicia sesión con email y contraseña sin recargar la página y navega a `destination`.
 * Devuelve `false` si las credenciales no son válidas.
 */
export function useCredentialsSignIn() {
  const router = useRouter();

  return async (credentials: LoginInput, destination: string): Promise<boolean> => {
    const result = await signIn(CREDENTIALS_PROVIDER_ID, { ...credentials, redirect: false });
    if (!result || result.error) return false;
    router.replace(destination);
    router.refresh();
    return true;
  };
}
