import { describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { findColumn, moveCard, neighboursOf, type BoardColumns } from "./board";

const { TODO, IN_PROGRESS, DONE } = TaskStatus;
type Card = { id: string; status: TaskStatus };
const card = (id: string, status: TaskStatus): Card => ({ id, status });
const ids = (list: Card[]) => list.map((item) => item.id);

function board(): BoardColumns<Card> {
  return {
    TODO: [card("a", TODO), card("b", TODO), card("c", TODO)],
    IN_PROGRESS: [card("d", IN_PROGRESS)],
    DONE: [],
  };
}

describe("moveCard (F07)", () => {
  it("TC-U-37: reordena dentro de la misma columna sin duplicar ni perder tarjetas", () => {
    const result = moveCard(board(), "c", TODO, 0);
    expect(ids(result.TODO)).toEqual(["c", "a", "b"]);
    expect(ids(moveCard(board(), "a", TODO, 2).TODO)).toEqual(["b", "c", "a"]);
  });

  it("TC-U-38: a otra columna cambia el estado y no muta las columnas originales", () => {
    const original = board();
    const result = moveCard(original, "a", DONE, 0);
    expect(ids(result.TODO)).toEqual(["b", "c"]);
    expect(result.DONE).toEqual([card("a", DONE)]);
    expect(ids(original.TODO)).toEqual(["a", "b", "c"]);
    expect(original.DONE).toEqual([]);
  });

  it("TC-U-39: valor límite — un índice fuera de rango se ajusta a los extremos", () => {
    expect(ids(moveCard(board(), "a", IN_PROGRESS, 99).IN_PROGRESS)).toEqual(["d", "a"]);
    expect(ids(moveCard(board(), "a", IN_PROGRESS, -5).IN_PROGRESS)).toEqual(["a", "d"]);
  });

  it("no hace nada con una tarjeta desconocida", () => {
    const original = board();
    expect(moveCard(original, "zzz", DONE, 0)).toBe(original);
  });
});

describe("neighboursOf (F07)", () => {
  it("TC-U-40: vecinas al inicio, en medio, al final y sola en la columna", () => {
    const columns = board();
    expect(neighboursOf(columns.TODO, "a")).toEqual({ beforeId: null, afterId: "b" });
    expect(neighboursOf(columns.TODO, "b")).toEqual({ beforeId: "a", afterId: "c" });
    expect(neighboursOf(columns.TODO, "c")).toEqual({ beforeId: "b", afterId: null });
    expect(neighboursOf(columns.IN_PROGRESS, "d")).toEqual({ beforeId: null, afterId: null });
    expect(neighboursOf(columns.TODO, "zzz")).toEqual({ beforeId: null, afterId: null });
  });
});

describe("findColumn (F07)", () => {
  it("TC-U-41: reconoce el id de una columna y el de una tarjeta", () => {
    expect(findColumn(board(), DONE)).toBe(DONE);
    expect(findColumn(board(), "d")).toBe(IN_PROGRESS);
    expect(findColumn(board(), "zzz")).toBeUndefined();
  });
});
