import { z } from "zod";
import { ApiError } from "./api-client";
import { ErrorCode, type FieldErrors } from "./api-types";

/** Primer mensaje de error por campo, listo para el `helperText` de un TextField. */
export type FormFieldErrors = Partial<Record<string, string>>;

const UNEXPECTED_ERROR_MESSAGE = "No se pudo guardar. Inténtalo de nuevo.";

export function fromZodError(error: z.ZodError): FormFieldErrors {
  const { fieldErrors } = z.flattenError(error);
  return firstMessages(fieldErrors as FieldErrors);
}

export function fromApiDetails(details: FieldErrors | undefined): FormFieldErrors {
  return details ? firstMessages(details) : {};
}

function firstMessages(errors: FieldErrors): FormFieldErrors {
  const result: FormFieldErrors = {};
  for (const [field, messages] of Object.entries(errors)) {
    if (messages?.[0]) result[field] = messages[0];
  }
  return result;
}

/**
 * Traduce un error de la API a errores de formulario: validación por campo, conflictos
 * asociados a un campo concreto (p. ej. nombre duplicado → `name`) o un mensaje general.
 */
export function formErrorsFromApi(
  error: unknown,
  conflictFields: Partial<Record<ErrorCode, string>> = {},
): { fieldErrors: FormFieldErrors; formError: string | null } {
  if (!(error instanceof ApiError)) {
    return { fieldErrors: {}, formError: UNEXPECTED_ERROR_MESSAGE };
  }
  if (error.code === ErrorCode.VALIDATION_ERROR && error.details) {
    return { fieldErrors: fromApiDetails(error.details), formError: null };
  }
  const field = conflictFields[error.code];
  if (field) return { fieldErrors: { [field]: error.message }, formError: null };
  return { fieldErrors: {}, formError: error.message };
}
