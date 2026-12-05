import { describe, expect, it } from "vitest";
import { DEFAULT_AUTHENTICATED_ROUTE, ROUTES, safeCallbackUrl } from "./routes";

describe("safeCallbackUrl (F02)", () => {
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "evil.com"])(
    "TC-U-47: rechaza el destino externo o peligroso %s",
    (value) => {
      expect(safeCallbackUrl(value)).toBe(DEFAULT_AUTHENTICATED_ROUTE);
    },
  );

  it("TC-U-48: conserva las rutas internas con su query", () => {
    expect(safeCallbackUrl("/tasks?status=TODO")).toBe("/tasks?status=TODO");
    expect(safeCallbackUrl(ROUTES.board)).toBe(ROUTES.board);
  });

  it.each([null, undefined, ""])("TC-U-48: sin valor (%s) usa la ruta por defecto", (value) => {
    expect(safeCallbackUrl(value)).toBe(DEFAULT_AUTHENTICATED_ROUTE);
  });

  it("TC-U-48: no vuelve a las páginas públicas de autenticación", () => {
    expect(safeCallbackUrl(ROUTES.login)).toBe(DEFAULT_AUTHENTICATED_ROUTE);
    expect(safeCallbackUrl(`${ROUTES.register}?x=1`)).toBe(DEFAULT_AUTHENTICATED_ROUTE);
  });
});
