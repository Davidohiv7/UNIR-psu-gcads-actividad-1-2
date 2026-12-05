import { describe, expect, it } from "vitest";
import { createProjectSchema, updateProjectSchema } from "./project.schemas";

describe("createProjectSchema (F16)", () => {
  it.each([
    ["#C97B26", true],
    ["azul", false],
    ["#abc", false],
    ["c97b26", false],
  ])("TC-U-19: color %s → válido=%s", (color, ok) => {
    expect(createProjectSchema.safeParse({ name: "Trabajo", color }).success).toBe(ok);
  });

  it("TC-U-19: el color válido se normaliza a minúsculas", () => {
    expect(createProjectSchema.parse({ name: "Trabajo", color: "#C97B26" }).color).toBe("#c97b26");
  });

  it("TC-U-19: el PATCH de proyecto exige al menos un campo", () => {
    expect(updateProjectSchema.safeParse({}).success).toBe(false);
    expect(updateProjectSchema.safeParse({ name: "Nuevo" }).success).toBe(true);
  });
});
