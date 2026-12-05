import { describe, expect, it } from "vitest";
import { TAG_NAME_MAX_LENGTH, createTagSchema } from "./tag.schemas";

describe("createTagSchema (F18)", () => {
  it.each([
    [TAG_NAME_MAX_LENGTH, true],
    [TAG_NAME_MAX_LENGTH + 1, false],
    [0, false],
  ])("TC-U-20: nombre de %i caracteres → válido=%s", (length, ok) => {
    expect(createTagSchema.safeParse({ name: "x".repeat(length), color: "#a46011" }).success).toBe(
      ok,
    );
  });
});
