/**
 * Utilidades comunes de las pruebas E2E. Cada test crea su propio usuario, así no depende de
 * datos de otros tests ni del orden de ejecución.
 */
import { test as base, expect, type Page } from "@playwright/test";

export const PASSWORD = "secreto123";
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface TestUser {
  name: string;
  email: string;
  password: string;
}

let counter = 0;
export function newUser(): TestUser {
  counter += 1;
  return {
    name: "Usuaria E2E",
    email: `e2e.${Date.now()}.${counter}@taskflow.local`,
    password: PASSWORD,
  };
}

/**
 * Fecha sin hora a `days` días de hoy. Los tests usan márgenes amplios (±10 días) para que la
 * diferencia de zona horaria entre el navegador y el servidor no cambie el resultado.
 */
export function dateFromToday(days: number): string {
  return new Date(Date.now() + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Crea la cuenta por la API (sin iniciar sesión). */
export async function registerViaApi(page: Page, user: TestUser): Promise<void> {
  const response = await page.request.post("/api/auth/register", { data: user });
  expect(response.status(), "registro por API").toBe(201);
}

/** Inicia sesión con el formulario real; espera a salir de /login. */
export async function loginViaUi(page: Page, user: TestUser, password = user.password) {
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

/** Usuario nuevo con la sesión iniciada en el navegador (cookie compartida con `page.request`). */
export async function signUpAndLogin(page: Page): Promise<TestUser> {
  const user = newUser();
  await registerViaApi(page, user);
  await page.goto("/login");
  await loginViaUi(page, user);
  await expect(page).toHaveURL(/\/dashboard$/);
  return user;
}

// --- Datos por la API, con la sesión del navegador -----------------------------------------

async function postJson<T>(page: Page, path: string, data: unknown): Promise<T> {
  const response = await page.request.post(path, { data });
  expect(response.ok(), `POST ${path} → ${response.status()}`).toBe(true);
  return (await response.json()) as T;
}

/** Id del proyecto "Personal" que se crea al registrarse. */
export async function personalProjectId(page: Page): Promise<string> {
  const response = await page.request.get("/api/projects");
  const projects = (await response.json()) as { id: string; name: string }[];
  const personal = projects.find((project) => project.name === "Personal");
  expect(personal, "proyecto Personal").toBeDefined();
  return personal!.id;
}

export function createTag(page: Page, name: string) {
  return postJson<{ id: string; name: string }>(page, "/api/tags", { name, color: "#a46011" });
}

export function createTask(
  page: Page,
  data: { title: string; projectId: string; status?: string; dueDate?: string | null },
) {
  return postJson<{ id: string; title: string }>(page, "/api/tasks", data);
}

export { base as test, expect };
