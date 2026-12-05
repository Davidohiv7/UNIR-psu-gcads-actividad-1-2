import "server-only";
import { ErrorCode } from "@/shared/lib/api-types";
import { isUniqueViolation } from "@/shared/server/db-errors";
import { ConflictError, NotFoundError } from "@/shared/server/http/errors";
import type { CreateProjectInput, ProjectDto, UpdateProjectInput } from "../domain/project.schemas";
import * as projectRepository from "./project.repository";

const NAME_TAKEN_MESSAGE = "Ya tienes un proyecto con ese nombre";
const NOT_FOUND_MESSAGE = "Proyecto no encontrado";

function rethrowNameTaken(error: unknown): never {
  if (isUniqueViolation(error)) {
    throw new ConflictError(ErrorCode.PROJECT_NAME_TAKEN, NAME_TAKEN_MESSAGE);
  }
  throw error;
}

export function listProjects(userId: string): Promise<ProjectDto[]> {
  return projectRepository.listProjects(userId);
}

export async function getProject(userId: string, id: string): Promise<ProjectDto> {
  const project = await projectRepository.findProject(userId, id);
  if (!project) throw new NotFoundError(NOT_FOUND_MESSAGE);
  return project;
}

export async function createProject(
  userId: string,
  input: CreateProjectInput,
): Promise<ProjectDto> {
  const id = await projectRepository.createProject(userId, input).catch(rethrowNameTaken);
  return getProject(userId, id);
}

export async function updateProject(
  userId: string,
  id: string,
  input: UpdateProjectInput,
): Promise<ProjectDto> {
  const updated = await projectRepository.updateProject(userId, id, input).catch(rethrowNameTaken);
  if (!updated) throw new NotFoundError(NOT_FOUND_MESSAGE);
  return getProject(userId, id);
}

/** Se permite borrar el último proyecto (decisión 2); la UI muestra NoProjectsScreen. */
export async function deleteProject(userId: string, id: string): Promise<void> {
  if (!(await projectRepository.deleteProject(userId, id))) {
    throw new NotFoundError(NOT_FOUND_MESSAGE);
  }
}
