/**
 * Orden de las tarjetas dentro de una columna del kanban (RF-52).
 * Cada tarjeta tiene una posición decimal; al insertar entre dos se usa el punto medio,
 * así que mover una tarjeta solo actualiza esa tarjeta.
 */

/** Separación entre posiciones consecutivas al crear tarjetas o reordenar una columna. */
export const POSITION_STEP = 1024;

/**
 * Hueco mínimo entre dos vecinas. Tras muchas inserciones en el mismo sitio los puntos medios
 * se acercan; por debajo de este valor se renumera la columna antes de insertar.
 */
export const MIN_POSITION_GAP = 1e-6;

/** Posición para colocar una tarjeta entre `before` y `after` (cualquiera puede faltar). */
export function positionBetween(before?: number, after?: number): number {
  if (before === undefined && after === undefined) return POSITION_STEP;
  if (before === undefined) return (after as number) - POSITION_STEP;
  if (after === undefined) return before + POSITION_STEP;
  return (before + after) / 2;
}

/** `true` si no queda hueco suficiente entre las dos vecinas. */
export function needsRebalance(before?: number, after?: number): boolean {
  return before !== undefined && after !== undefined && after - before < MIN_POSITION_GAP;
}

/** Posiciones equiespaciadas para renumerar una columna de `count` tarjetas. */
export function evenlySpacedPositions(count: number): number[] {
  return Array.from({ length: count }, (_, index) => (index + 1) * POSITION_STEP);
}
