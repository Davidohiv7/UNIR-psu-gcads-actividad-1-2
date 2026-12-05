import "server-only";
import { ErrorCode } from "@/shared/lib/api-types";
import { isUniqueViolation } from "@/shared/server/db-errors";
import { ConflictError, NotFoundError } from "@/shared/server/http/errors";
import type { CreateTagInput, TagDto, UpdateTagInput } from "../domain/tag.schemas";
import * as tagRepository from "./tag.repository";

const NAME_TAKEN_MESSAGE = "Ya tienes una etiqueta con ese nombre";
const NOT_FOUND_MESSAGE = "Etiqueta no encontrada";

function rethrowNameTaken(error: unknown): never {
  if (isUniqueViolation(error)) {
    throw new ConflictError(ErrorCode.TAG_NAME_TAKEN, NAME_TAKEN_MESSAGE);
  }
  throw error;
}

export function listTags(userId: string): Promise<TagDto[]> {
  return tagRepository.listTags(userId);
}

export async function getTag(userId: string, id: string): Promise<TagDto> {
  const tag = await tagRepository.findTag(userId, id);
  if (!tag) throw new NotFoundError(NOT_FOUND_MESSAGE);
  return tag;
}

export async function createTag(userId: string, input: CreateTagInput): Promise<TagDto> {
  const id = await tagRepository.createTag(userId, input).catch(rethrowNameTaken);
  return getTag(userId, id);
}

export async function updateTag(
  userId: string,
  id: string,
  input: UpdateTagInput,
): Promise<TagDto> {
  const updated = await tagRepository.updateTag(userId, id, input).catch(rethrowNameTaken);
  if (!updated) throw new NotFoundError(NOT_FOUND_MESSAGE);
  return getTag(userId, id);
}

export async function deleteTag(userId: string, id: string): Promise<void> {
  if (!(await tagRepository.deleteTag(userId, id))) throw new NotFoundError(NOT_FOUND_MESSAGE);
}
