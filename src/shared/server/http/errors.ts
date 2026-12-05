import "server-only";
import { ErrorCode, type FieldErrors } from "@/shared/lib/api-types";

export const HttpStatus = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export type HttpStatus = (typeof HttpStatus)[keyof typeof HttpStatus];

/** Error de aplicación con código de negocio y estado HTTP. Los servicios lanzan subclases de este error. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly status: HttpStatus,
    message: string,
    readonly details?: FieldErrors,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Los datos enviados no son válidos", details?: FieldErrors) {
    super(ErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Debes iniciar sesión") {
    super(ErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, message);
  }
}

/** También se usa para recursos de otro usuario, para no revelar que existen (RF-05). */
export class NotFoundError extends AppError {
  constructor(message = "Recurso no encontrado") {
    super(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, message);
  }
}

type ConflictCode =
  | typeof ErrorCode.EMAIL_TAKEN
  | typeof ErrorCode.PROJECT_NAME_TAKEN
  | typeof ErrorCode.TAG_NAME_TAKEN;

export class ConflictError extends AppError {
  constructor(code: ConflictCode, message: string) {
    super(code, HttpStatus.CONFLICT, message);
  }
}
