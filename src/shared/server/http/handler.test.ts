import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ErrorCode, type ApiErrorBody } from "@/shared/lib/api-types";
import { ConflictError, HttpStatus, NotFoundError } from "./errors";
import { json, noContent, parseBody, parseQuery, withErrorHandling } from "./handler";

const URL_BASE = "http://localhost/api/test";
const schema = z.object({ title: z.string().min(1), count: z.coerce.number().int() });

const jsonRequest = (body: string) =>
  new Request(URL_BASE, { method: "POST", body, headers: { "content-type": "application/json" } });

async function errorOf(response: Response): Promise<ApiErrorBody["error"]> {
  return ((await response.json()) as ApiErrorBody).error;
}

describe("withErrorHandling (F09)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("devuelve la respuesta del handler cuando no hay errores", async () => {
    const response = await withErrorHandling(async () => json({ ok: true }))(
      new Request(URL_BASE),
      {},
    );
    expect(response.status).toBe(HttpStatus.OK);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("TC-U-49: NotFoundError → 404 y ConflictError → 409, con su código y el formato { error }", async () => {
    const notFound = await withErrorHandling(async () => {
      throw new NotFoundError("Tarea no encontrada");
    })(new Request(URL_BASE), {});
    expect(notFound.status).toBe(HttpStatus.NOT_FOUND);
    expect(await errorOf(notFound)).toEqual({
      code: ErrorCode.NOT_FOUND,
      message: "Tarea no encontrada",
    });

    const conflict = await withErrorHandling(async () => {
      throw new ConflictError(ErrorCode.EMAIL_TAKEN, "Ya existe una cuenta con ese email");
    })(new Request(URL_BASE), {});
    expect(conflict.status).toBe(HttpStatus.CONFLICT);
    expect((await errorOf(conflict)).code).toBe(ErrorCode.EMAIL_TAKEN);
  });

  it("TC-U-50: un ZodError se traduce a 400 VALIDATION_ERROR con errores por campo", async () => {
    const response = await withErrorHandling(async () => {
      schema.parse({ title: "" });
      return json({});
    })(new Request(URL_BASE), {});
    const error = await errorOf(response);
    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(Object.keys(error.details ?? {})).toEqual(expect.arrayContaining(["title", "count"]));
  });

  it("TC-U-51: un error inesperado da 500 sin exponer su mensaje y se registra", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await withErrorHandling(async () => {
      throw new Error("detalle interno secreto");
    })(new Request(URL_BASE), {});
    const error = await errorOf(response);
    expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(error.code).toBe(ErrorCode.INTERNAL_ERROR);
    expect(error.message).not.toContain("secreto");
    expect(logged).toHaveBeenCalled();
  });

  it("noContent responde 204 sin cuerpo", async () => {
    const response = noContent();
    expect(response.status).toBe(HttpStatus.NO_CONTENT);
    expect(await response.text()).toBe("");
  });
});

describe("parseBody y parseQuery (F09)", () => {
  it("TC-U-52: un cuerpo que no es JSON da 400 con mensaje específico", async () => {
    await expect(parseBody(jsonRequest("{no-json"), schema)).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      message: "El cuerpo de la petición no es un JSON válido",
    });
  });

  it("parseBody devuelve los datos validados y transformados, o 400 con detalle", async () => {
    expect(await parseBody(jsonRequest('{"title":"Tarea","count":"3"}'), schema)).toEqual({
      title: "Tarea",
      count: 3,
    });
    await expect(parseBody(jsonRequest('{"title":"","count":1}'), schema)).rejects.toMatchObject({
      details: { title: expect.any(Array) },
    });
  });

  it("TC-U-53: parseQuery convierte valores válidos y rechaza los inválidos", () => {
    expect(parseQuery(new Request(`${URL_BASE}?title=Hola&count=7`), schema)).toEqual({
      title: "Hola",
      count: 7,
    });
    expect(() => parseQuery(new Request(`${URL_BASE}?title=Hola&count=abc`), schema)).toThrowError(
      expect.objectContaining({ code: ErrorCode.VALIDATION_ERROR }),
    );
  });
});
