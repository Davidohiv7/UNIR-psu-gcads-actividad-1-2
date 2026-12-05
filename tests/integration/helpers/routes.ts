/**
 * Handlers de la API agrupados para los tests de integración, con atajos tipados para las
 * peticiones más habituales. Cada atajo devuelve `{ status, body }`.
 */
import * as registerRoute from "@/app/api/auth/register/route";
import * as prioritiesRoute from "@/app/api/priorities/route";
import * as projectRoute from "@/app/api/projects/[id]/route";
import * as projectsRoute from "@/app/api/projects/route";
import * as statsRoute from "@/app/api/stats/route";
import * as tagRoute from "@/app/api/tags/[id]/route";
import * as tagsRoute from "@/app/api/tags/route";
import * as moveRoute from "@/app/api/tasks/[id]/move/route";
import * as taskRoute from "@/app/api/tasks/[id]/route";
import * as tasksRoute from "@/app/api/tasks/route";
import type { ProjectDto } from "@/modules/projects/domain/project.schemas";
import type { StatsDto } from "@/modules/stats/domain/stats.types";
import type { TagDto } from "@/modules/tags/domain/tag.schemas";
import type { TaskDto } from "@/modules/tasks/domain/task.types";
import type { ApiErrorBody } from "@/shared/lib/api-types";
import { call } from "./http";

export const routes = {
  register: registerRoute,
  priorities: prioritiesRoute,
  projects: projectsRoute,
  project: projectRoute,
  tags: tagsRoute,
  tag: tagRoute,
  tasks: tasksRoute,
  task: taskRoute,
  move: moveRoute,
  stats: statsRoute,
};

/** Respuesta de error de la API (para afirmar `body.error.code`). */
export type ErrorBody = ApiErrorBody;

type Query = Record<string, string | number | boolean>;

export const api = {
  listTasks: (query: Query = {}) => call<TaskDto[]>(tasksRoute.GET, { query }),
  createTask: (body: unknown) => call<TaskDto>(tasksRoute.POST, { method: "POST", body }),
  getTask: (id: string) => call<TaskDto>(taskRoute.GET, { params: { id } }),
  updateTask: (id: string, body: unknown) =>
    call<TaskDto>(taskRoute.PATCH, { method: "PATCH", body, params: { id } }),
  deleteTask: (id: string) => call(taskRoute.DELETE, { method: "DELETE", params: { id } }),
  moveTask: (id: string, body: unknown) =>
    call<TaskDto>(moveRoute.PATCH, { method: "PATCH", body, params: { id } }),

  listProjects: () => call<ProjectDto[]>(projectsRoute.GET),
  createProject: (body: unknown) => call<ProjectDto>(projectsRoute.POST, { method: "POST", body }),
  getProject: (id: string) => call<ProjectDto>(projectRoute.GET, { params: { id } }),
  updateProject: (id: string, body: unknown) =>
    call<ProjectDto>(projectRoute.PATCH, { method: "PATCH", body, params: { id } }),
  deleteProject: (id: string) => call(projectRoute.DELETE, { method: "DELETE", params: { id } }),

  listTags: () => call<TagDto[]>(tagsRoute.GET),
  createTag: (body: unknown) => call<TagDto>(tagsRoute.POST, { method: "POST", body }),
  updateTag: (id: string, body: unknown) =>
    call<TagDto>(tagRoute.PATCH, { method: "PATCH", body, params: { id } }),
  deleteTag: (id: string) => call(tagRoute.DELETE, { method: "DELETE", params: { id } }),

  stats: () => call<StatsDto>(statsRoute.GET),
};
