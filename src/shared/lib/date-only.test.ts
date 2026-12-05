import { describe, expect, it } from "vitest";
import {
  addDays,
  dateOnlyToUtcDate,
  isDateOnly,
  localDateOnly,
  utcDateToDateOnly,
} from "./date-only";

describe("Fechas sin hora (F11, F12)", () => {
  it("valida el formato YYYY-MM-DD y rechaza fechas imposibles", () => {
    expect(isDateOnly("2026-12-05")).toBe(true);
    expect(isDateOnly("2026-02-30")).toBe(false);
    expect(isDateOnly("2026-1-5")).toBe(false);
  });

  it("convierte ida y vuelta entre texto y medianoche UTC", () => {
    const date = dateOnlyToUtcDate("2026-12-05");
    expect(date.toISOString()).toBe("2026-12-05T00:00:00.000Z");
    expect(utcDateToDateOnly(date)).toBe("2026-12-05");
  });

  it("TC-U-45: valor límite — a las 23:30 del 31 de diciembre devuelve el día local, no el UTC", () => {
    expect(localDateOnly(new Date(2026, 11, 31, 23, 30))).toBe("2026-12-31");
    expect(localDateOnly(new Date(2027, 0, 1, 0, 5))).toBe("2027-01-01");
  });

  it("TC-U-46: suma días cruzando de mes, de año y en año bisiesto", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-12-05", 0)).toBe("2026-12-05");
  });
});
