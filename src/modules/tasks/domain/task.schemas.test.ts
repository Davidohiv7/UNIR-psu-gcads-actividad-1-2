import { describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import {
  TASK_MAX_TAGS,
  TASK_TITLE_MAX_LENGTH,
  createTaskSchema,
  moveTaskSchema,
  updateTaskSchema,
} from "./task.schemas";

const PROJECT_ID = "p1";
const valid = (extra: Record<string, unknown> = {}) =>
  createTaskSchema.safeParse({ title: "Tarea", projectId: PROJECT_ID, ...extra });

describe("createTaskSchema (F05)", () => {
  it("TC-U-08: solo título y proyecto; recorta el título y la descripción en blanco pasa a null", () => {
    expect(
      createTaskSchema.parse({
        title: "  Comprar pan  ",
        projectId: PROJECT_ID,
        description: "   ",
      }),
    ).toEqual({ title: "Comprar pan", projectId: PROJECT_ID, description: null });
  });

  it.each([
    ["vacío", "", false],
    ["solo espacios", "   ", false],
    ["1 carácter", "a", true],
    [`${TASK_TITLE_MAX_LENGTH} caracteres`, "x".repeat(TASK_TITLE_MAX_LENGTH), true],
    [`${TASK_TITLE_MAX_LENGTH + 1} caracteres`, "x".repeat(TASK_TITLE_MAX_LENGTH + 1), false],
  ])("TC-U-09: valor límite del título — %s", (_label, title, ok) => {
    expect(valid({ title }).success).toBe(ok);
  });

  it("TC-U-10: estado inexistente y prioridad no positiva son inválidos, con mensaje en español", () => {
    const status = valid({ status: "BLOQUEADA" });
    expect(status.success).toBe(false);
    expect(status.error?.issues[0]?.message).toBe("Estado inválido");
    expect(valid({ priorityId: 0 }).success).toBe(false);
    expect(valid({ priorityId: -1 }).success).toBe(false);
    expect(valid({ priorityId: 1.5 }).success).toBe(false);
  });

  it.each([
    ["2026-02-28", true],
    ["2026-02-29", false], // 2026 no es bisiesto
    ["2028-02-29", true], // 2028 sí
    ["2026-13-01", false],
    ["2026-1-5", false],
    ["2026-12-05T10:00", false],
  ])("TC-U-11: fecha límite %s → válida=%s", (dueDate, ok) => {
    expect(valid({ dueDate }).success).toBe(ok);
  });

  it("TC-U-12: etiquetas duplicadas se eliminan; más de 20 es inválido", () => {
    expect(valid({ tagIds: ["t1", "t1", "t2"] }).data?.tagIds).toEqual(["t1", "t2"]);
    const tags = (n: number) => Array.from({ length: n }, (_, i) => `t${i}`);
    expect(valid({ tagIds: tags(TASK_MAX_TAGS) }).success).toBe(true);
    expect(valid({ tagIds: tags(TASK_MAX_TAGS + 1) }).success).toBe(false);
  });
});

describe("updateTaskSchema (F05)", () => {
  it("TC-U-13: PATCH vacío es inválido; dueDate null es válido para quitar la fecha", () => {
    const empty = updateTaskSchema.safeParse({});
    expect(empty.success).toBe(false);
    expect(empty.error?.issues[0]?.message).toBe("Indica al menos un campo a modificar");
    expect(updateTaskSchema.parse({ dueDate: null })).toEqual({ dueDate: null });
  });
});

describe("moveTaskSchema (F07)", () => {
  it("TC-U-14: mover sin vecinas o con vecinas nulas es válido (columna vacía)", () => {
    expect(moveTaskSchema.parse({ status: TaskStatus.DONE })).toEqual({ status: TaskStatus.DONE });
    expect(
      moveTaskSchema.parse({ status: TaskStatus.TODO, beforeId: null, afterId: null }),
    ).toEqual({ status: TaskStatus.TODO, beforeId: null, afterId: null });
  });
});
