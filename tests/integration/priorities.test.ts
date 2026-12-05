import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/priorities/route";
import type { PriorityDto } from "@/modules/tasks/domain/priority";
import { createUser } from "./helpers/factories";
import { call } from "./helpers/http";
import { actAs } from "./helpers/session";

describe("Catálogo de prioridades (F05)", () => {
  it("TC-I-35: devuelve las tres prioridades ordenadas por value", async () => {
    const user = await createUser();
    actAs(user.id);

    const { status, body } = await call<PriorityDto[]>(GET);

    expect(status).toBe(200);
    expect(body.map(({ value, label }) => ({ value, label }))).toEqual([
      { value: 1, label: "Baja" },
      { value: 2, label: "Media" },
      { value: 3, label: "Alta" },
    ]);
  });
});
