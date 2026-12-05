import {
  createTag,
  createTask,
  dateFromToday,
  expect,
  personalProjectId,
  signUpAndLogin,
  test,
} from "./fixtures";

test.describe("Lista de tareas", () => {
  test("TC-E-03: crear, editar, completar y borrar una tarea desde la lista", async ({ page }) => {
    await signUpAndLogin(page);
    await createTag(page, "urgente");
    const title = "Comprar regalo";
    const editedTitle = "Comprar regalo de cumpleaños";

    await page.goto("/tasks");

    // Crear, con etiqueta y fecha límite.
    await page.getByRole("button", { name: "Nueva tarea" }).click();
    const createDialog = page.getByRole("dialog", { name: "Nueva tarea" });
    await createDialog.getByLabel("Título").fill(title);
    await createDialog.getByLabel("Fecha límite").fill(dateFromToday(10));
    await createDialog.getByLabel("Etiquetas").click();
    await page.getByRole("option", { name: "urgente" }).click();
    await createDialog.getByRole("button", { name: "Crear tarea" }).click();

    await expect(page.getByText("Tarea creada")).toBeVisible();
    const item = page.getByRole("listitem").filter({ hasText: title });
    await expect(item).toBeVisible();
    await expect(item.getByText("urgente")).toBeVisible();

    // Editar el título.
    await page.getByRole("button", { name: `Editar ${title}` }).click();
    const editDialog = page.getByRole("dialog", { name: "Editar tarea" });
    await editDialog.getByLabel("Título").fill(editedTitle);
    await editDialog.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Tarea actualizada")).toBeVisible();
    const editedItem = page.getByRole("listitem").filter({ hasText: editedTitle });
    await expect(editedItem).toBeVisible();

    // Completar. Se usa click() y no check(): la casilla cambia cuando responde la API (y con
    // ella su nombre accesible), y check() exige que el cambio sea inmediato.
    await editedItem.getByRole("checkbox", { name: "Marcar como hecha" }).click();
    await expect(editedItem.getByRole("checkbox", { name: "Marcar como pendiente" })).toBeChecked();

    // Borrar, con confirmación.
    await page.getByRole("button", { name: `Eliminar ${editedTitle}` }).click();
    await page
      .getByRole("dialog", { name: "Eliminar tarea" })
      .getByRole("button", { name: "Eliminar" })
      .click();
    await expect(page.getByText("Tarea eliminada")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: editedTitle })).toHaveCount(0);
  });

  test("TC-E-04: los filtros se reflejan en la URL y se conservan al recargar", async ({
    page,
  }) => {
    await signUpAndLogin(page);
    const projectId = await personalProjectId(page);
    await createTask(page, { title: "Vencida E2E", projectId, dueDate: dateFromToday(-10) });
    await createTask(page, { title: "Futura E2E", projectId, dueDate: dateFromToday(10) });
    await createTask(page, { title: "Otra vencida", projectId, dueDate: dateFromToday(-10) });

    await page.goto("/tasks");
    await expect(page.getByRole("listitem")).toHaveCount(3);

    // click() y no check(): el interruptor refleja la URL, que cambia tras la navegación.
    await page.getByLabel("Solo vencidas").click();
    await expect(page).toHaveURL(/overdue=true/);
    await expect(page.getByLabel("Solo vencidas")).toBeChecked();
    await page.getByLabel("Buscar").fill("Vencida E2E");
    await expect(page).toHaveURL(/q=Vencida\+E2E/);

    const items = page.getByRole("listitem");
    await expect(items).toHaveCount(1);
    await expect(items.first()).toContainText("Vencida E2E");

    await page.reload();
    await expect(page.getByLabel("Solo vencidas")).toBeChecked();
    await expect(page.getByLabel("Buscar")).toHaveValue("Vencida E2E");
    await expect(page.getByRole("listitem")).toHaveCount(1);
    await expect(page.getByRole("listitem").first()).toContainText("Vencida E2E");
  });
});
