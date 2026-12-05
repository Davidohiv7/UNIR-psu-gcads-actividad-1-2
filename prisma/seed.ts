/**
 * Datos de demostración (`pnpm db:seed`). Es idempotente: borra el usuario demo (en cascada)
 * y lo vuelve a crear, salvo con `--skip-if-exists`. No toca el catálogo de prioridades,
 * que inserta la migración.
 *
 * Las fechas son relativas al día de ejecución, para que siempre haya tareas vencidas,
 * próximas a vencer y completadas en los últimos 14 días (dashboard).
 */
import { z } from "zod";
import { TaskStatus } from "@/generated/prisma/client";
import { hashPassword } from "@/modules/auth/server/password";
import { POSITION_STEP } from "@/modules/board/domain/position";
import { PRIORITY_VALUE, type PriorityValue } from "@/modules/tasks/domain/priority";
import { db } from "@/shared/server/db";
import { primaryScale, secondaryScale, neutral } from "@/shared/theme/palette";

const DEMO_USER = { name: "Usuario Demo", email: "demo@taskflow.local" } as const;
const MIN_PASSWORD_LENGTH = 8;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
/**
 * Con este argumento el seed no hace nada si el usuario demo ya existe. Lo usa el servicio
 * `migrate` de Docker, que se ejecuta en cada arranque: así no se pierden los cambios del demo.
 */
const SKIP_IF_EXISTS_FLAG = "--skip-if-exists";

const PROJECTS = {
  personal: {
    name: "Personal",
    description: "Recados y asuntos del día a día",
    color: primaryScale[500],
  },
  work: {
    name: "Trabajo",
    description: "Tareas del equipo y entregas",
    color: secondaryScale[600],
  },
  study: { name: "Estudios", description: "Máster en IA", color: primaryScale[800] },
} as const;

const TAGS = {
  urgent: { name: "urgente", color: secondaryScale[700] },
  home: { name: "casa", color: primaryScale[400] },
  meeting: { name: "reunión", color: primaryScale[700] },
  reading: { name: "lectura", color: secondaryScale[400] },
  admin: { name: "trámites", color: neutral },
} as const;

type ProjectKey = keyof typeof PROJECTS;
type TagKey = keyof typeof TAGS;

interface SeedTask {
  title: string;
  description?: string;
  project: ProjectKey;
  status: TaskStatus;
  priority: PriorityValue;
  /** Días desde hoy hasta la fecha límite (negativo = vencida). */
  dueInDays?: number;
  /** Solo para DONE: hace cuántos días se completó. */
  completedDaysAgo?: number;
  tags?: TagKey[];
}

const { LOW, MEDIUM, HIGH } = PRIORITY_VALUE;
const { TODO, IN_PROGRESS, DONE } = TaskStatus;

const TASKS: SeedTask[] = [
  // Vencidas (fecha pasada y no completadas)
  {
    title: "Renovar el DNI",
    project: "personal",
    status: TODO,
    priority: HIGH,
    dueInDays: -3,
    tags: ["admin", "urgent"],
  },
  {
    title: "Enviar informe trimestral",
    project: "work",
    status: IN_PROGRESS,
    priority: HIGH,
    dueInDays: -1,
    tags: ["urgent"],
  },
  {
    title: "Entregar ejercicio de redes neuronales",
    project: "study",
    status: TODO,
    priority: MEDIUM,
    dueInDays: -2,
  },
  // Vencen en los próximos 7 días
  {
    title: "Preparar la demo del sprint",
    project: "work",
    status: IN_PROGRESS,
    priority: HIGH,
    dueInDays: 1,
    tags: ["meeting"],
  },
  {
    title: "Pagar la factura de la luz",
    project: "personal",
    status: TODO,
    priority: MEDIUM,
    dueInDays: 2,
    tags: ["home", "admin"],
  },
  {
    title: "Leer el capítulo 4 de Deep Learning",
    project: "study",
    status: TODO,
    priority: MEDIUM,
    dueInDays: 3,
    tags: ["reading"],
  },
  {
    title: "Revisar pull requests pendientes",
    project: "work",
    status: TODO,
    priority: MEDIUM,
    dueInDays: 4,
  },
  {
    title: "Reservar mesa para el cumpleaños",
    project: "personal",
    status: TODO,
    priority: LOW,
    dueInDays: 6,
  },
  // Más adelante o sin fecha
  {
    title: "Planificar vacaciones de verano",
    project: "personal",
    status: TODO,
    priority: LOW,
    dueInDays: 30,
  },
  {
    title: "Actividad 1: desarrollo con asistentes de IA",
    description: "Gestor de tareas generado con Claude Code",
    project: "study",
    status: IN_PROGRESS,
    priority: HIGH,
    dueInDays: 10,
    tags: ["urgent"],
  },
  { title: "Actualizar dependencias del backend", project: "work", status: TODO, priority: LOW },
  {
    title: "Ordenar el trastero",
    project: "personal",
    status: TODO,
    priority: LOW,
    tags: ["home"],
  },
  {
    title: "Repasar apuntes de transformers",
    project: "study",
    status: IN_PROGRESS,
    priority: MEDIUM,
    dueInDays: 12,
    tags: ["reading"],
  },
  {
    title: "Documentar la API interna",
    project: "work",
    status: IN_PROGRESS,
    priority: MEDIUM,
    dueInDays: 9,
  },
  // Completadas en los últimos 14 días (gráfico del dashboard)
  {
    title: "Comprar regalo para Ana",
    project: "personal",
    status: DONE,
    priority: MEDIUM,
    dueInDays: -1,
    completedDaysAgo: 1,
  },
  {
    title: "Reunión de planificación",
    project: "work",
    status: DONE,
    priority: HIGH,
    completedDaysAgo: 1,
    tags: ["meeting"],
  },
  {
    title: "Configurar el entorno de desarrollo",
    project: "study",
    status: DONE,
    priority: MEDIUM,
    completedDaysAgo: 2,
  },
  {
    title: "Corregir bug del login",
    project: "work",
    status: DONE,
    priority: HIGH,
    completedDaysAgo: 3,
    tags: ["urgent"],
  },
  {
    title: "Llevar el coche al taller",
    project: "personal",
    status: DONE,
    priority: MEDIUM,
    completedDaysAgo: 5,
    tags: ["admin"],
  },
  {
    title: "Leer artículo sobre RAG",
    project: "study",
    status: DONE,
    priority: LOW,
    completedDaysAgo: 6,
    tags: ["reading"],
  },
  {
    title: "Retrospectiva del sprint",
    project: "work",
    status: DONE,
    priority: MEDIUM,
    completedDaysAgo: 8,
    tags: ["meeting"],
  },
  {
    title: "Limpiar la nevera",
    project: "personal",
    status: DONE,
    priority: LOW,
    completedDaysAgo: 9,
    tags: ["home"],
  },
  {
    title: "Entregar práctica de regresión",
    project: "study",
    status: DONE,
    priority: HIGH,
    completedDaysAgo: 11,
  },
  {
    title: "Migrar el pipeline de CI",
    project: "work",
    status: DONE,
    priority: MEDIUM,
    completedDaysAgo: 13,
  },
  // Completada hace más de 14 días (no aparece en el gráfico)
  {
    title: "Darse de alta en el máster",
    project: "study",
    status: DONE,
    priority: HIGH,
    completedDaysAgo: 40,
    tags: ["admin"],
  },
];

/** Fecha sin hora (medianoche UTC) del día local actual desplazado `offsetDays`. */
function localDateFromToday(offsetDays: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays));
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * MS_PER_DAY);
}

async function main(): Promise<void> {
  const password = z
    .string({ error: "Falta SEED_DEMO_PASSWORD en .env" })
    .min(
      MIN_PASSWORD_LENGTH,
      `SEED_DEMO_PASSWORD debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
    )
    .parse(process.env.SEED_DEMO_PASSWORD);

  const priorities = await db.priority.findMany();
  const priorityIdByValue = new Map(priorities.map((priority) => [priority.value, priority.id]));
  const priorityIdOf = (value: PriorityValue): number => {
    const id = priorityIdByValue.get(value);
    if (id === undefined) {
      throw new Error("Faltan prioridades en la base de datos. Ejecuta antes `pnpm db:migrate`.");
    }
    return id;
  };

  if (process.argv.includes(SKIP_IF_EXISTS_FLAG)) {
    const exists = (await db.user.count({ where: { email: DEMO_USER.email } })) > 0;
    if (exists) {
      console.log(`Seed omitido: ${DEMO_USER.email} ya existe (${SKIP_IF_EXISTS_FLAG}).`);
      return;
    }
  }

  await db.user.deleteMany({ where: { email: DEMO_USER.email } });

  const user = await db.user.create({
    data: { ...DEMO_USER, passwordHash: await hashPassword(password) },
  });

  const projectIds = {} as Record<ProjectKey, string>;
  for (const [key, project] of Object.entries(PROJECTS) as [
    ProjectKey,
    (typeof PROJECTS)[ProjectKey],
  ][]) {
    const created = await db.project.create({ data: { ...project, userId: user.id } });
    projectIds[key] = created.id;
  }

  const tagIds = {} as Record<TagKey, string>;
  for (const [key, tag] of Object.entries(TAGS) as [TagKey, (typeof TAGS)[TagKey]][]) {
    const created = await db.tag.create({ data: { ...tag, userId: user.id } });
    tagIds[key] = created.id;
  }

  // Posición consecutiva dentro de cada columna (estado) del kanban.
  const nextPosition: Record<TaskStatus, number> = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };

  for (const task of TASKS) {
    nextPosition[task.status] += POSITION_STEP;
    const completedAt = task.completedDaysAgo === undefined ? null : daysAgo(task.completedDaysAgo);

    await db.task.create({
      data: {
        userId: user.id,
        projectId: projectIds[task.project],
        priorityId: priorityIdOf(task.priority),
        title: task.title,
        description: task.description ?? null,
        status: task.status,
        dueDate: task.dueInDays === undefined ? null : localDateFromToday(task.dueInDays),
        position: nextPosition[task.status],
        completedAt,
        // Las completadas se crean unos días antes de completarse, para que las fechas sean coherentes.
        ...(completedAt && { createdAt: daysAgo((task.completedDaysAgo ?? 0) + 3) }),
        tags: { create: (task.tags ?? []).map((tag) => ({ tagId: tagIds[tag] })) },
      },
    });
  }

  console.log(
    `Seed completado: ${DEMO_USER.email} con ${Object.keys(PROJECTS).length} proyectos, ` +
      `${Object.keys(TAGS).length} etiquetas y ${TASKS.length} tareas.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
