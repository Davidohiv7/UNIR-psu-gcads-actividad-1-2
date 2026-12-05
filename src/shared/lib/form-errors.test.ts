import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ApiError } from "./api-client";
import { ErrorCode } from "./api-types";
import { formErrorsFromApi, fromApiDetails, fromZodError } from "./form-errors";

describe("Errores de formulario (F09)", () => {
  it("TC-U-54: un error de validación de la API se reparte por campos", () => {
    const error = new ApiError(400, ErrorCode.VALIDATION_ERROR, "Datos no válidos", {
      title: ["Introduce un título", "otro"],
    });
    expect(formErrorsFromApi(error)).toEqual({
      fieldErrors: { title: "Introduce un título" },
      formError: null,
    });
  });

  it("TC-U-54: un conflicto asociado a un campo se muestra en ese campo", () => {
    const error = new ApiError(
      409,
      ErrorCode.PROJECT_NAME_TAKEN,
      "Ya tienes un proyecto con ese nombre",
    );
    expect(formErrorsFromApi(error, { [ErrorCode.PROJECT_NAME_TAKEN]: "name" })).toEqual({
      fieldErrors: { name: "Ya tienes un proyecto con ese nombre" },
      formError: null,
    });
  });

  it("TC-U-54: otros errores de la API y errores desconocidos dan un mensaje general", () => {
    expect(formErrorsFromApi(new ApiError(404, ErrorCode.NOT_FOUND, "No existe")).formError).toBe(
      "No existe",
    );
    expect(formErrorsFromApi(new Error("red caída")).formError).toBe(
      "No se pudo guardar. Inténtalo de nuevo.",
    );
  });

  it("fromZodError y fromApiDetails toman el primer mensaje de cada campo", () => {
    const result = z.object({ name: z.string().min(1, "Obligatorio") }).safeParse({ name: "" });
    expect(result.success).toBe(false);
    if (!result.success) expect(fromZodError(result.error)).toEqual({ name: "Obligatorio" });
    expect(fromApiDetails(undefined)).toEqual({});
  });
});
