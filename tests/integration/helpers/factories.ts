/**
 * Factorías de datos para los tests de integración: crean filas directamente con Prisma,
 * con valores por defecto razonables que cada test sobrescribe solo donde le importa.
 */
import { TaskStatus } from "@/generated/prisma/enums";
import { POSITION_STEP } from "@/modules/board/domain/position";
import { PRIORITY_VALUE, type PriorityValue } from "@/modules/tasks/domain/priority";
import { dateOnlyToUtcDate, type DateOnly } from "@/shared/lib/date-only";
import { db } from "@/shared/server/db";

let sequence = 0;
const next = () => ++sequence;

/**
 * Por defecto el usuario no tiene un hash real: Argon2id es lento a propósito y la mayoría de los
 * tests no inician sesión. Los tests de credenciales pasan un `passwordHash` real.
 */
const PLACEHOLDER_PASSWORD_HASH = "sin-hash-en-tests";

export async function createUser(
  overrides: { name?: string; email?: string; passwordHash?: string } = {},
) {
  const n = next();
  return db.user.create({
    data: {
      name: overrides.name ?? `Usuario ${n}`,
      email: overrides.email ?? `usuario${n}@test.local`,
      passwordHash: overrides.passwordHash ?? PLACEHOLDER_PASSWORD_HASH,
    },
  });
}

export async function createProject(
  userId: string,
  overrides: { name?: string; color?: string } = {},
) {
  return db.project.create({
    data: {
      userId,
      name: overrides.name ?? `Proyecto ${next()}`,
      color: overrides.color ?? "#3498db",
    },
  });
}

export async function createTag(userId: string, overrides: { name?: string; color?: string } = {}) {
  return db.tag.create({
    data: {
      userId,
      name: overrides.name ?? `etiqueta${next()}`,
      color: overrides.color ?? "#a46011",
    },
  });
}

export async function priorityId(value: PriorityValue = PRIORITY_VALUE.MEDIUM): Promise<number> {
  const priority = await db.priority.findUniqueOrThrow({ where: { value } });
  return priority.id;
}

interface TaskOverrides {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: PriorityValue;
  dueDate?: DateOnly | null;
  position?: number;
  completedAt?: Date | null;
  tagIds?: string[];
}

export async function createTask(userId: string, projectId: string, overrides: TaskOverrides = {}) {
  const status = overrides.status ?? TaskStatus.TODO;
  return db.task.create({
    data: {
      userId,
      projectId,
      title: overrides.title ?? `Tarea ${next()}`,
      description: overrides.description ?? null,
      status,
      priorityId: await priorityId(overrides.priority),
      dueDate: overrides.dueDate ? dateOnlyToUtcDate(overrides.dueDate) : null,
      position: overrides.position ?? next() * POSITION_STEP,
      completedAt:
        overrides.completedAt !== undefined
          ? overrides.completedAt
          : status === TaskStatus.DONE
            ? new Date()
            : null,
      tags: { create: (overrides.tagIds ?? []).map((tagId) => ({ tagId })) },
    },
  });
}

/** Usuario con un proyecto: el punto de partida de la mayoría de los tests. */
export async function createUserWithProject() {
  const user = await createUser();
  const project = await createProject(user.id);
  return { user, project };
}
