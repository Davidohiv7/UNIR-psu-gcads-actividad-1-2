import "server-only";
import { TaskStatus } from "@/generated/prisma/enums";
import { db } from "@/shared/server/db";
import type { CreateProjectInput, ProjectDto, UpdateProjectInput } from "../domain/project.schemas";

type ProjectRow = {
  id: string;
  name: string;
  description: string | null;
  color: string;
  createdAt: Date;
};

const projectSelect = {
  id: true,
  name: true,
  description: true,
  color: true,
  createdAt: true,
} as const;

/** Contadores de tareas (totales y completadas) por proyecto, calculados en la BD. */
async function countTasksByProject(
  userId: string,
  projectIds: string[],
): Promise<Map<string, { taskCount: number; doneCount: number }>> {
  const groups = await db.task.groupBy({
    by: ["projectId", "status"],
    where: { userId, projectId: { in: projectIds } },
    _count: { _all: true },
  });
  const counts = new Map(projectIds.map((id) => [id, { taskCount: 0, doneCount: 0 }]));
  for (const group of groups) {
    const entry = counts.get(group.projectId);
    if (!entry) continue;
    entry.taskCount += group._count._all;
    if (group.status === TaskStatus.DONE) entry.doneCount += group._count._all;
  }
  return counts;
}

async function withCounts(userId: string, rows: ProjectRow[]): Promise<ProjectDto[]> {
  const counts = await countTasksByProject(
    userId,
    rows.map((row) => row.id),
  );
  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
    taskCount: counts.get(row.id)?.taskCount ?? 0,
    doneCount: counts.get(row.id)?.doneCount ?? 0,
  }));
}

export async function listProjects(userId: string): Promise<ProjectDto[]> {
  const rows = await db.project.findMany({
    where: { userId },
    select: projectSelect,
    orderBy: [{ createdAt: "asc" }, { name: "asc" }],
  });
  return withCounts(userId, rows);
}

export async function findProject(userId: string, id: string): Promise<ProjectDto | null> {
  const row = await db.project.findFirst({ where: { id, userId }, select: projectSelect });
  if (!row) return null;
  const [project] = await withCounts(userId, [row]);
  return project ?? null;
}

export async function projectExists(userId: string, id: string): Promise<boolean> {
  return (await db.project.count({ where: { id, userId } })) > 0;
}

export async function createProject(userId: string, input: CreateProjectInput): Promise<string> {
  const { id } = await db.project.create({ data: { ...input, userId }, select: { id: true } });
  return id;
}

/** Devuelve `false` si el proyecto no existe o no es del usuario. */
export async function updateProject(
  userId: string,
  id: string,
  input: UpdateProjectInput,
): Promise<boolean> {
  const { count } = await db.project.updateMany({ where: { id, userId }, data: input });
  return count > 0;
}

/** Borra el proyecto y, en cascada, sus tareas (RF-12). */
export async function deleteProject(userId: string, id: string): Promise<boolean> {
  const { count } = await db.project.deleteMany({ where: { id, userId } });
  return count > 0;
}
