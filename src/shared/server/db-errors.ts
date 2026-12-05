import "server-only";
import { Prisma } from "@/generated/prisma/client";

/** Código de Prisma para la violación de una restricción UNIQUE. */
const PRISMA_UNIQUE_VIOLATION = "P2002";

export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === PRISMA_UNIQUE_VIOLATION
  );
}
