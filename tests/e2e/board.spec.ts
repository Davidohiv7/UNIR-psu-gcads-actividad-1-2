import type { Locator, Page } from "@playwright/test";
import { createTask, expect, personalProjectId, signUpAndLogin, test } from "./fixtures";

const TODO = "Por hacer";
const IN_PROGRESS = "En progreso";

/** Columna del tablero (cada una es una <section> con aria-label). */
const column = (page: Page, name: string) => page.getByRole("region", { name });
/** Tarjeta por su título (su nombre accesible empieza por el título). */
const cardIn = (scope: Page | Locator, title: string) =>
  scope.getByRole("button", { name: new RegExp(`^${title}\\.`) });

/**
 * Arrastra con el ratón como un usuario: dnd-kit solo empieza a arrastrar tras moverse
 * 6 px, así que se hace un primer movimiento corto y luego se desplaza hasta la columna.
 */
async function dragCardToColumn(page: Page, card: Locator, target: Locator) {
  const from = await card.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error("No se encontró la tarjeta o la columna en pantalla");
  const startX = from.x + from.width / 2;
  const startY = from.y + from.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 12, startY + 12, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, to.y + 90, { steps: 20 });
  await page.mouse.up();
}

test.describe("Tablero kanban", () => {
  test.beforeEach(async ({ page }) => {
    await signUpAndLogin(page);
    const projectId = await personalProjectId(page);
    await createTask(page, { title: "Tarjeta A", projectId });
    await page.goto("/board");
    await expect(cardIn(column(page, TODO), "Tarjeta A")).toBeVisible();
  });

  test("TC-E-05: arrastrar a otra columna cambia el estado y persiste tras recargar", async ({
    page,
  }) => {
    const moved = page.waitForResponse(
      (response) => response.url().includes("/move") && response.status() === 200,
    );
    await dragCardToColumn(
      page,
      cardIn(column(page, TODO), "Tarjeta A"),
      column(page, IN_PROGRESS),
    );
    await moved;

    await expect(cardIn(column(page, IN_PROGRESS), "Tarjeta A")).toBeVisible();
    await expect(cardIn(column(page, TODO), "Tarjeta A")).toHaveCount(0);

    await page.reload();
    await expect(cardIn(column(page, IN_PROGRESS), "Tarjeta A")).toBeVisible();
    await expect(column(page, TODO).getByText("Suelta aquí una tarea")).toBeVisible();
  });

  test("TC-E-06: si la API falla, la tarjeta vuelve a su columna y se avisa", async ({ page }) => {
    await page.route("**/api/tasks/*/move", (route) =>
      route.fulfill({
        status: 500,
        json: { error: { code: "INTERNAL_ERROR", message: "Fallo simulado" } },
      }),
    );

    await dragCardToColumn(
      page,
      cardIn(column(page, TODO), "Tarjeta A"),
      column(page, IN_PROGRESS),
    );

    await expect(
      page.getByText("No se pudo mover la tarea. Se ha devuelto a su sitio."),
    ).toBeVisible();
    await expect(cardIn(column(page, TODO), "Tarjeta A")).toBeVisible();
    await expect(cardIn(column(page, IN_PROGRESS), "Tarjeta A")).toHaveCount(0);
  });
});
