import { expect, loginViaUi, newUser, registerViaApi, signUpAndLogin, test } from "./fixtures";

test.describe("Autenticación", () => {
  test("TC-E-02: sin sesión redirige a /login y, tras iniciarla, vuelve a la página pedida", async ({
    page,
  }) => {
    const user = newUser();
    await registerViaApi(page, user);

    await page.goto("/tasks?status=TODO");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Ftasks%3Fstatus%3DTODO$/);

    // Contraseña incorrecta: mensaje genérico, sin revelar si el email existe.
    await loginViaUi(page, user, "contraseña-incorrecta");
    // Filtrado por texto: Next.js añade su propio role="alert" vacío (el anunciador de rutas).
    await expect(
      page.getByRole("alert").filter({ hasText: "Email o contraseña incorrectos" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);

    await loginViaUi(page, user);
    await expect(page).toHaveURL(/\/tasks\?status=TODO$/);
    await expect(page.getByRole("heading", { name: "Tareas", level: 1 })).toBeVisible();
  });

  test("TC-E-07: cerrar sesión vuelve a /login en el mismo origen (regresión del bug de puertos)", async ({
    page,
    baseURL,
  }) => {
    await signUpAndLogin(page);

    await page.getByRole("button", { name: "Abrir menú de usuario" }).click();
    await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();

    await expect(page).toHaveURL(/\/login$/);
    // El bug de la Actividad 1 llevaba a la dirección interna del servidor (otro host o puerto).
    expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);

    // La sesión está cerrada de verdad: las páginas privadas vuelven a pedir login.
    await page.goto("/tasks");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Ftasks$/);
  });
});
