import { describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import {
  DEFAULT_TASK_FILTERS,
  countActiveFilters,
  parseTaskFilters,
  serializeTaskFilters,
} from "./task.filters";
import { SortOrder, TaskSort, taskFiltersSchema } from "./task.schemas";

describe("Filtros de la lista en la URL (F15)", () => {
  it("TC-U-21: una query vacía aplica el orden por defecto", () => {
    expect(taskFiltersSchema.parse({})).toEqual({
      sort: TaskSort.CREATED_AT,
      order: SortOrder.DESC,
    });
    expect(parseTaskFilters(new URLSearchParams())).toEqual(DEFAULT_TASK_FILTERS);
  });

  it("TC-U-22: convierte los valores de texto de la URL a sus tipos", () => {
    expect(
      parseTaskFilters(new URLSearchParams("priorityId=3&overdue=true&q=  pan ")),
    ).toMatchObject({ priorityId: 3, overdue: true, q: "pan" });
    expect(parseTaskFilters(new URLSearchParams("overdue=false")).overdue).toBe(false);
  });

  it("TC-U-23: descarta solo los parámetros inválidos y conserva el resto", () => {
    const params = new URLSearchParams("status=BLOQUEADA&projectId=p1&sort=titulo");
    expect(parseTaskFilters(params)).toEqual({ ...DEFAULT_TASK_FILTERS, projectId: "p1" });
  });

  it("TC-U-24: al serializar omite vacíos, falsos y valores por defecto", () => {
    expect(
      serializeTaskFilters({ ...DEFAULT_TASK_FILTERS, q: "", overdue: false }).toString(),
    ).toBe("");
    expect(
      serializeTaskFilters({
        status: TaskStatus.TODO,
        overdue: true,
        sort: TaskSort.PRIORITY,
        order: SortOrder.DESC,
      }).toString(),
    ).toBe("status=TODO&overdue=true&sort=priority");
  });

  it("TC-U-25: serializar y volver a parsear devuelve los mismos filtros", () => {
    const filters = {
      projectId: "p1",
      status: TaskStatus.DONE,
      priorityId: 2,
      tagId: "t1",
      overdue: true,
      q: "informe",
      sort: TaskSort.DUE_DATE,
      order: SortOrder.ASC,
    };
    expect(parseTaskFilters(serializeTaskFilters(filters))).toEqual(filters);
  });

  it("countActiveFilters no cuenta el orden ni los filtros vacíos", () => {
    expect(countActiveFilters({ ...DEFAULT_TASK_FILTERS, sort: TaskSort.PRIORITY })).toBe(0);
    expect(countActiveFilters({ ...DEFAULT_TASK_FILTERS, tagId: "t1", overdue: true })).toBe(2);
  });
});
