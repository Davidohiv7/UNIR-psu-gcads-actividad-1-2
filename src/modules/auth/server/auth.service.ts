import "server-only";
import { ErrorCode } from "@/shared/lib/api-types";
import { isUniqueViolation } from "@/shared/server/db-errors";
import { ConflictError } from "@/shared/server/http/errors";
import type { LoginInput, PublicUser, RegisterInput } from "../domain/auth.schemas";
import { hashPassword, verifyPassword } from "./password";
import { createUserWithDefaultProject, findUserByEmail } from "./user.repository";

const EMAIL_TAKEN_MESSAGE = "Ya existe una cuenta con ese email";

/** Registra un usuario nuevo con su proyecto "Personal". */
export async function register(input: RegisterInput): Promise<PublicUser> {
  if (await findUserByEmail(input.email)) {
    throw new ConflictError(ErrorCode.EMAIL_TAKEN, EMAIL_TAKEN_MESSAGE);
  }
  try {
    return await createUserWithDefaultProject({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    });
  } catch (error) {
    // Dos registros simultáneos con el mismo email: la restricción UNIQUE decide.
    if (isUniqueViolation(error)) {
      throw new ConflictError(ErrorCode.EMAIL_TAKEN, EMAIL_TAKEN_MESSAGE);
    }
    throw error;
  }
}

// Hash de referencia para comparar cuando el email no existe, de modo que la respuesta tarde
// lo mismo exista o no la cuenta (evita enumerar usuarios por tiempo de respuesta).
let dummyHashPromise: Promise<string> | undefined;
const DUMMY_PASSWORD = "taskflow-dummy-password";

/** Devuelve el usuario si las credenciales son correctas; si no, `null` (sin decir qué falló). */
export async function verifyCredentials(input: LoginInput): Promise<PublicUser | null> {
  const user = await findUserByEmail(input.email);
  if (!user) {
    dummyHashPromise ??= hashPassword(DUMMY_PASSWORD);
    await verifyPassword(await dummyHashPromise, input.password);
    return null;
  }
  const isValid = await verifyPassword(user.passwordHash, input.password);
  return isValid ? { id: user.id, name: user.name, email: user.email } : null;
}
