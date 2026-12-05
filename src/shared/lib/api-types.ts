/**
 * Contrato de errores de la API (RNF-02), compartido por servidor y cliente.
 * Respuesta de error: `{ error: { code, message, details? } }`.
 */
export const ErrorCode = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  NOT_FOUND: "NOT_FOUND",
  EMAIL_TAKEN: "EMAIL_TAKEN",
  PROJECT_NAME_TAKEN: "PROJECT_NAME_TAKEN",
  TAG_NAME_TAKEN: "TAG_NAME_TAKEN",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** Errores de validación por campo: `{ campo: ["mensaje", ...] }`. */
export type FieldErrors = Record<string, string[]>;

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: FieldErrors;
  };
}
