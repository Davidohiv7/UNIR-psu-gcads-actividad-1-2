import { describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { DEFAULT_PROJECT } from "@/modules/projects/domain/project.constants";
import { COMPLETED_WINDOW_DAYS, DUE_SOON_DAYS } from "@/modules/stats/domain/stats.types";
import { DEFAULT_PRIORITY_VALUE, PRIORITY_VALUE } from "./priority";
import {
  SORT_ORDER_LABEL,
  TASK_SORT_LABEL,
  TASK_STATUS_LABEL,
  TASK_STATUS_ORDER,
} from "./task.labels";
import { SortOrder, TaskSort } from "./task.schemas";

/**
 * TC-U-57 (añadido tras el análisis de cobertura): los catálogos de constantes deben ser
 * coherentes con los enums. Si se añade un estado al esquema y se olvida su etiqueta o su
 * columna, el tablero o los filtros fallarían en silencio.
 */
describe("Coherencia de catálogos (F05, F07)", () => {
  const statuses = Object.values(TaskStatus);

  it("TC-U-57: cada estado tiene etiqueta y aparece una sola vez en el orden de columnas", () => {
    expect(Object.keys(TASK_STATUS_LABEL).sort()).toEqual([...statuses].sort());
    expect([...TASK_STATUS_ORDER].sort()).toEqual([...statuses].sort());
    expect(new Set(TASK_STATUS_ORDER).size).toBe(TASK_STATUS_ORDER.length);
    expect(TASK_STATUS_ORDER[0]).toBe(TaskStatus.TODO);
    expect(TASK_STATUS_ORDER.at(-1)).toBe(TaskStatus.DONE);
  });

  it("TC-U-57: cada criterio y sentido de orden tiene etiqueta", () => {
    expect(Object.keys(TASK_SORT_LABEL).sort()).toEqual(Object.values(TaskSort).sort());
    expect(Object.keys(SORT_ORDER_LABEL).sort()).toEqual(Object.values(SortOrder).sort());
  });

  it("TC-U-57: las prioridades son crecientes y la de por defecto es una de ellas", () => {
    const values = [PRIORITY_VALUE.LOW, PRIORITY_VALUE.MEDIUM, PRIORITY_VALUE.HIGH];
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(new Set(values).size).toBe(values.length);
    expect(values).toContain(DEFAULT_PRIORITY_VALUE);
  });

  it("TC-U-57: ventanas del dashboard y proyecto por defecto coherentes", () => {
    expect(COMPLETED_WINDOW_DAYS).toBeGreaterThan(DUE_SOON_DAYS);
    expect(DEFAULT_PROJECT.name).toBe("Personal");
    expect(DEFAULT_PROJECT.color).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
