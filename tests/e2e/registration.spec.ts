import { expect, test } from "@playwright/test";

test.describe("Registro", () => {
  test("TC-E-01: crear una cuenta inicia sesión y crea el proyecto Personal", async ({ page }) => {
    const email = `e2e.${Date.now()}@taskflow.local`;

    await page.goto("/register");
    await page.getByLabel("Nombre").fill("Usuaria E2E");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill("secreto123");
    await page.getByLabel("Confirmar contraseña").fill("secreto123");
    await page.getByRole("button", { name: "Crear cuenta" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();

    await page.goto("/projects");
    await expect(page.getByRole("heading", { name: "Personal" })).toBeVisible();
  });
});
