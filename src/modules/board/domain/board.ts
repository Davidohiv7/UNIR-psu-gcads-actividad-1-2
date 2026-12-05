import type { TaskStatus } from "@/generated/prisma/enums";

/** Tarjetas de cada columna del tablero, en el orden en que se muestran. */
export type BoardColumns<TCard extends { id: string }> = Record<TaskStatus, TCard[]>;

/** Columna en la que está `id`, que puede ser el id de una tarjeta o el de la propia columna. */
export function findColumn<TCard extends { id: string }>(
  columns: BoardColumns<TCard>,
  id: string,
): TaskStatus | undefined {
  if (id in columns) return id as TaskStatus;
  return (Object.keys(columns) as TaskStatus[]).find((status) =>
    columns[status].some((card) => card.id === id),
  );
}

/**
 * Mueve una tarjeta a `toStatus` en la posición `toIndex` (se acota a los límites de la columna).
 * Devuelve columnas nuevas, sin modificar las originales; la tarjeta cambia también su `status`.
 */
export function moveCard<TCard extends { id: string; status: TaskStatus }>(
  columns: BoardColumns<TCard>,
  cardId: string,
  toStatus: TaskStatus,
  toIndex: number,
): BoardColumns<TCard> {
  const fromStatus = findColumn(columns, cardId);
  if (!fromStatus) return columns;
  const card = columns[fromStatus].find((item) => item.id === cardId);
  if (!card) return columns;

  const next = {
    ...columns,
    [fromStatus]: columns[fromStatus].filter((item) => item.id !== cardId),
  };
  const target = [...next[toStatus]];
  const index = Math.max(0, Math.min(toIndex, target.length));
  target.splice(index, 0, { ...card, status: toStatus });
  return { ...next, [toStatus]: target };
}

/** Tarjetas vecinas de `cardId` en su columna: lo que espera `PATCH /api/tasks/:id/move`. */
export function neighboursOf<TCard extends { id: string }>(
  column: TCard[],
  cardId: string,
): { beforeId: string | null; afterId: string | null } {
  const index = column.findIndex((card) => card.id === cardId);
  if (index === -1) return { beforeId: null, afterId: null };
  return {
    beforeId: column[index - 1]?.id ?? null,
    afterId: column[index + 1]?.id ?? null,
  };
}
