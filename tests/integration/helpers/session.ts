/** Usuario "autenticado" en los tests de integración (lo lee el mock de `auth()` en setup.ts). */
export const sessionState: { userId: string | null } = { userId: null };

/** Ejecuta las siguientes peticiones como el usuario indicado (o sin sesión con `null`). */
export function actAs(userId: string | null): void {
  sessionState.userId = userId;
}

export function resetSession(): void {
  sessionState.userId = null;
}
