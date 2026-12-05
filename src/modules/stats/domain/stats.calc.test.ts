import { describe, expect, it } from "vitest";
import { fillMissingDays, toPercent } from "./stats.calc";

describe("toPercent (F11)", () => {
  it("TC-U-42: redondea, no divide entre cero y llega a 100", () => {
    expect(toPercent(0, 0)).toBe(0);
    expect(toPercent(1, 3)).toBe(33);
    expect(toPercent(2, 3)).toBe(67);
    expect(toPercent(4, 4)).toBe(100);
  });
});

describe("fillMissingDays (F11)", () => {
  it("TC-U-43: serie continua que termina hoy, con 0 en los huecos, cruzando de año", () => {
    expect(fillMissingDays([{ date: "2026-12-31", count: 2 }], "2027-01-02", 4)).toEqual([
      { date: "2026-12-30", count: 0 },
      { date: "2026-12-31", count: 2 },
      { date: "2027-01-01", count: 0 },
      { date: "2027-01-02", count: 0 },
    ]);
  });

  it("TC-U-43: cruza el cambio de mes", () => {
    expect(fillMissingDays([], "2026-03-01", 2).map((day) => day.date)).toEqual([
      "2026-02-28",
      "2026-03-01",
    ]);
  });

  it("TC-U-44: ignora las filas fuera de la ventana", () => {
    const result = fillMissingDays([{ date: "2026-11-01", count: 5 }], "2026-12-05", 14);
    expect(result).toHaveLength(14);
    expect(result.every((day) => day.count === 0)).toBe(true);
  });
});
