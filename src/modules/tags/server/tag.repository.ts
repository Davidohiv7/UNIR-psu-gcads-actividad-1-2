import "server-only";
import { db } from "@/shared/server/db";
import type { CreateTagInput, TagDto, UpdateTagInput } from "../domain/tag.schemas";

const tagSelect = {
  id: true,
  name: true,
  color: true,
  _count: { select: { tasks: true } },
} as const;

type TagRow = { id: string; name: string; color: string; _count: { tasks: number } };

function toTagDto({ _count, ...tag }: TagRow): TagDto {
  return { ...tag, taskCount: _count.tasks };
}

export async function listTags(userId: string): Promise<TagDto[]> {
  const rows = await db.tag.findMany({
    where: { userId },
    select: tagSelect,
    orderBy: { name: "asc" },
  });
  return rows.map(toTagDto);
}

export async function findTag(userId: string, id: string): Promise<TagDto | null> {
  const row = await db.tag.findFirst({ where: { id, userId }, select: tagSelect });
  return row ? toTagDto(row) : null;
}

/** Cuántos de `ids` son etiquetas del usuario (para validar los `tagIds` de una tarea). */
export function countOwnedTags(userId: string, ids: string[]): Promise<number> {
  return db.tag.count({ where: { userId, id: { in: ids } } });
}

export async function createTag(userId: string, input: CreateTagInput): Promise<string> {
  const { id } = await db.tag.create({ data: { ...input, userId }, select: { id: true } });
  return id;
}

export async function updateTag(
  userId: string,
  id: string,
  input: UpdateTagInput,
): Promise<boolean> {
  const { count } = await db.tag.updateMany({ where: { id, userId }, data: input });
  return count > 0;
}

/** Borra la etiqueta; la cascada la quita de sus tareas. */
export async function deleteTag(userId: string, id: string): Promise<boolean> {
  const { count } = await db.tag.deleteMany({ where: { id, userId } });
  return count > 0;
}
