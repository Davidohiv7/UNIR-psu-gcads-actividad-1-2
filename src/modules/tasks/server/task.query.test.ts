import { describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { SortOrder, TaskSort } from "../domain/task.schemas";
import { buildTaskOrderBy, buildTaskWhere } from "./task.query";

const USER_ID = "user-1";
const TODAY = "2026-12-05";

describe("buildTaskWhere (F01, F08)", () => {
  it("TC-U-26: siempre filtra por el usuario, aunque no haya más filtros", () => {
    expect(buildTaskWhere(USER_ID, {}, TODAY)).toEqual({ userId: USER_ID });
  });

  it("TC-U-27: combina proyecto, estado, prioridad y etiqueta (AND)", () => {
    expect(
      buildTaskWhere(
        USER_ID,
        { projectId: "p1", status: TaskStatus.TODO, priorityId: 3, tagId: "t1" },
        TODAY,
      ),
    ).toEqual({
      userId: USER_ID,
      projectId: "p1",
      status: TaskStatus.TODO,
      priorityId: 3,
      tags: { some: { tagId: "t1" } },
    });
  });

  it("TC-U-28: vencidas = fecha anterior a hoy (medianoche UTC) y no completada", () => {
    expect(buildTaskWhere(USER_ID, { overdue: true }, TODAY).AND).toEqual([
      { dueDate: { lt: new Date("2026-12-05T00:00:00.000Z") } },
      { status: { not: TaskStatus.DONE } },
    ]);
    expect(buildTaskWhere(USER_ID, { overdue: false }, TODAY)).toEqual({ userId: USER_ID });
  });

  it("TC-U-29: busca en título y descripción sin distinguir mayúsculas", () => {
    expect(buildTaskWhere(USER_ID, { q: "árbol" }, TODAY).OR).toEqual([
      { title: { contains: "árbol", mode: "insensitive" } },
      { description: { contains: "árbol", mode: "insensitive" } },
    ]);
  });
});

describe("buildTaskOrderBy (F10)", () => {
  it("TC-U-30: la prioridad se ordena por el valor numérico del catálogo", () => {
    expect(buildTaskOrderBy(TaskSort.PRIORITY, SortOrder.DESC)[0]).toEqual({
      priority: { value: SortOrder.DESC },
    });
  });

  it("TC-U-31: las tareas sin fecha van al final en ambos sentidos", () => {
    for (const order of Object.values(SortOrder)) {
      expect(buildTaskOrderBy(TaskSort.DUE_DATE, order)[0]).toEqual({
        dueDate: { sort: order, nulls: "last" },
      });
    }
  });

  it("TC-U-32: todos los criterios tienen desempates estables y terminan en id", () => {
    for (const sort of Object.values(TaskSort)) {
      const orderBy = buildTaskOrderBy(sort, SortOrder.ASC);
      expect(orderBy.length).toBeGreaterThan(1);
      expect(orderBy.at(-1)).toEqual({ id: "asc" });
    }
    expect(buildTaskOrderBy(TaskSort.POSITION, SortOrder.ASC)[0]).toEqual({ position: "asc" });
    expect(buildTaskOrderBy(TaskSort.CREATED_AT, SortOrder.DESC)[0]).toEqual({ createdAt: "desc" });
  });
});
