import { describe, expect, it } from "vitest";
import {
  MIN_POSITION_GAP,
  POSITION_STEP,
  evenlySpacedPositions,
  needsRebalance,
  positionBetween,
} from "./position";

describe("positionBetween (F07)", () => {
  it("TC-U-33: en una columna vacía usa el paso inicial", () => {
    expect(positionBetween()).toBe(POSITION_STEP);
  });

  it("TC-U-34: inserta al inicio, al final y estrictamente entre dos tarjetas", () => {
    expect(positionBetween(undefined, 1024)).toBe(1024 - POSITION_STEP);
    expect(positionBetween(2048)).toBe(2048 + POSITION_STEP);
    expect(positionBetween(1024, 2048)).toBe(1536);

    const between = positionBetween(1, 1.5);
    expect(between).toBeGreaterThan(1);
    expect(between).toBeLessThan(1.5);
  });
});

describe("Renumeración de la columna (F13)", () => {
  it("TC-U-35: valor límite — solo se renumera si el hueco es menor que el mínimo y hay dos vecinas", () => {
    expect(needsRebalance(1, 1 + MIN_POSITION_GAP / 2)).toBe(true);
    // Límite exacto con valores representables sin error: 0 y MIN_POSITION_GAP. Con 1 y
    // 1 + MIN_POSITION_GAP la resta en coma flotante da 9.99…e-7 (< mínimo) y renumeraría:
    // un efecto inocuo (renumera una inserción antes), documentado en la bitácora.
    expect(needsRebalance(0, MIN_POSITION_GAP)).toBe(false);
    expect(needsRebalance(0, MIN_POSITION_GAP * 0.99)).toBe(true);
    expect(needsRebalance(1024, 2048)).toBe(false);
    expect(needsRebalance(undefined, 1)).toBe(false);
    expect(needsRebalance(1)).toBe(false);
  });

  it("TC-U-36: genera posiciones equiespaciadas", () => {
    expect(evenlySpacedPositions(3)).toEqual([1024, 2048, 3072]);
    expect(evenlySpacedPositions(0)).toEqual([]);
  });
});
