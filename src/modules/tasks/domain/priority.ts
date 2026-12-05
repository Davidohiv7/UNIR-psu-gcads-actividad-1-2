/**
 * Valores del catálogo de prioridades (tabla `Priority`, insertada en la primera migración).
 * Las etiquetas visibles salen de la base de datos; estas constantes solo sirven para
 * referirse a una prioridad concreta en código (valor por defecto, seed y tests).
 */
export const PRIORITY_VALUE = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
} as const;

export type PriorityValue = (typeof PRIORITY_VALUE)[keyof typeof PRIORITY_VALUE];

/** Prioridad asignada a una tarea nueva si no se indica otra (RF-22). */
export const DEFAULT_PRIORITY_VALUE: PriorityValue = PRIORITY_VALUE.MEDIUM;

/** Fila del catálogo tal como la devuelve `GET /api/priorities`. */
export interface PriorityDto {
  id: number;
  value: number;
  label: string;
}
