import { describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { isOverdue, resolveCompletedAt } from "./task.rules";

const { TODO, IN_PROGRESS, DONE } = TaskStatus;
const NOW = new Date("2026-12-05T10:00:00.000Z");
const EARLIER = new Date("2026-12-01T09:00:00.000Z");
const TODAY = "2026-12-05";

describe("resolveCompletedAt (F06, transición de estados)", () => {
  it("TC-U-01: al entrar en DONE se fija completedAt a ahora", () => {
    expect(resolveCompletedAt(TODO, DONE, null, NOW)).toEqual(NOW);
    expect(resolveCompletedAt(IN_PROGRESS, DONE, null, NOW)).toEqual(NOW);
  });

  it("TC-U-02: DONE → DONE conserva la fecha original", () => {
    expect(resolveCompletedAt(DONE, DONE, EARLIER, NOW)).toEqual(EARLIER);
  });

  it("TC-U-03: al salir de DONE se limpia completedAt", () => {
    expect(resolveCompletedAt(DONE, TODO, EARLIER, NOW)).toBeNull();
    expect(resolveCompletedAt(DONE, IN_PROGRESS, EARLIER, NOW)).toBeNull();
  });

  it("TC-U-04: entre estados no completados sigue en null", () => {
    expect(resolveCompletedAt(TODO, IN_PROGRESS, null, NOW)).toBeNull();
    expect(resolveCompletedAt(IN_PROGRESS, TODO, null, NOW)).toBeNull();
  });
});

describe("isOverdue (F12)", () => {
  it("TC-U-05: valor límite — vencida solo si la fecha es anterior a hoy", () => {
    expect(isOverdue({ dueDate: "2026-12-04", status: TODO }, TODAY)).toBe(true);
    expect(isOverdue({ dueDate: TODAY, status: TODO }, TODAY)).toBe(false);
    expect(isOverdue({ dueDate: "2026-12-06", status: TODO }, TODAY)).toBe(false);
  });

  it("TC-U-06: una tarea completada nunca está vencida", () => {
    expect(isOverdue({ dueDate: "2026-01-01", status: DONE }, TODAY)).toBe(false);
  });

  it("TC-U-07: sin fecha límite no está vencida", () => {
    expect(isOverdue({ dueDate: null, status: IN_PROGRESS }, TODAY)).toBe(false);
  });
});
