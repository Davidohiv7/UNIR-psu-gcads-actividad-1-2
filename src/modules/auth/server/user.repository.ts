import "server-only";
import { db } from "@/shared/server/db";
import { DEFAULT_PROJECT } from "@/modules/projects/domain/project.constants";
import type { PublicUser } from "../domain/auth.schemas";

const publicUserSelect = { id: true, name: true, email: true } as const;

export function findUserByEmail(email: string) {
  return db.user.findUnique({ where: { email } });
}

export async function userExists(id: string): Promise<boolean> {
  return (await db.user.count({ where: { id } })) > 0;
}

/** Crea el usuario y su proyecto por defecto en una sola transacción (RF-01, RF-13). */
export function createUserWithDefaultProject(data: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<PublicUser> {
  return db.user.create({
    data: { ...data, projects: { create: { ...DEFAULT_PROJECT } } },
    select: publicUserSelect,
  });
}
