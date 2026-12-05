import type { TaskStatus } from "@/generated/prisma/enums";
import type { DateOnly } from "@/shared/lib/date-only";
import type { PriorityDto } from "./priority";

/** Tarea tal como la devuelve la API. */
export interface TaskDto {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: PriorityDto;
  project: { id: string; name: string; color: string };
  tags: { id: string; name: string; color: string }[];
  dueDate: DateOnly | null;
  position: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
