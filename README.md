# TaskFlow

Gestor de tareas personales: proyectos, etiquetas, prioridades, lista con filtros, tablero kanban y dashboard. Desarrollado íntegramente con un asistente de IA (Claude Code) como **Actividad 1** del curso de desarrollo con asistentes de IA. La **Actividad 2** añade el entorno de pruebas automatizadas, también generado con IA (ver [Pruebas](#pruebas)).

| Documento                                                  | Contenido                                          |
| ---------------------------------------------------------- | -------------------------------------------------- |
| [docs/especificacion.md](docs/especificacion.md)           | Requisitos funcionales y no funcionales            |
| [docs/plan-implementacion.md](docs/plan-implementacion.md) | Modelo de datos, API, vistas, decisiones de diseño |
| [docs/arquitectura.md](docs/arquitectura.md)               | Estructura de carpetas, capas y convenciones       |
| [docs/api.http](docs/api.http)                             | Ejemplos ejecutables de la API REST                |
| [docs/plan-pruebas.md](docs/plan-pruebas.md)               | Plan de pruebas de la Actividad 2                  |
| [docs/pruebas/estrategia.md](docs/pruebas/estrategia.md)   | Funcionalidades priorizadas por riesgo y alcance   |
| [docs/pruebas/casos.md](docs/pruebas/casos.md)             | Catálogo de los 100 casos de prueba                |

## Ejecutar con Docker (recomendado)

Requisito: Docker con Docker Compose.

```bash
docker compose up --build
```

No hace falta crear un `.env`: todas las variables tienen un valor por defecto en `docker-compose.yml`. Para cambiar puertos, credenciales o la zona horaria, copia `.env.example` a `.env` y edítalo.

> El `AUTH_SECRET` por defecto es público (está en el repositorio). Sirve para evaluar la aplicación en local. En cualquier despliegue real define uno propio en `.env`, por ejemplo con `openssl rand -base64 32`.

Abre http://localhost:3000 e inicia sesión con el usuario demo:

- **Email:** `demo@taskflow.local`
- **Contraseña:** el valor de `SEED_DEMO_PASSWORD` en `.env` (por defecto `demo1234`)

También puedes crear una cuenta nueva desde "Regístrate".

Qué ocurre al arrancar:

1. `db` levanta PostgreSQL 17 con un volumen persistente.
2. `migrate` aplica las migraciones y, si `SEED_DEMO_DATA=true` (por defecto), crea el usuario demo con datos de ejemplo. Solo lo hace si el usuario demo aún no existe, así que reiniciar no borra tus cambios.
3. `app` arranca cuando `migrate` termina correctamente. Es una imagen mínima con la salida _standalone_ de Next.js y se ejecuta con un usuario sin privilegios.

Comandos útiles:

```bash
docker compose down        # detiene los contenedores; los datos se conservan
docker compose down -v     # detiene y BORRA la base de datos
```

## Desarrollo local

Requisitos: Node.js 22 o superior, pnpm (con Corepack basta `corepack enable`) y Docker para PostgreSQL.

```bash
cp .env.example .env   # y ajusta AUTH_SECRET
pnpm install           # también genera el cliente de Prisma
pnpm db:up             # solo PostgreSQL, en Docker
pnpm db:migrate        # tablas y catálogo de prioridades
pnpm db:seed           # opcional: usuario demo (lo recrea desde cero)
pnpm dev               # http://localhost:3000
```

| Script                        | Qué hace                                                 |
| ----------------------------- | -------------------------------------------------------- |
| `pnpm dev`                    | Servidor de desarrollo                                   |
| `pnpm check`                  | Lint + formato + comprobación de tipos                   |
| `pnpm format`                 | Formatea el código con Prettier                          |
| `pnpm build`                  | Build de producción (salida _standalone_)                |
| `pnpm db:up` / `pnpm db:down` | Levanta o detiene los contenedores                       |
| `pnpm db:migrate`             | Aplica migraciones (y crea nuevas si cambia el esquema)  |
| `pnpm db:seed`                | Recrea el usuario demo con datos de ejemplo              |
| `pnpm db:reset`               | Borra la base de datos y la recrea desde las migraciones |
| `pnpm db:studio`              | Prisma Studio para inspeccionar los datos                |

## Pruebas

Tres capas, cada una con su comando. El diseño de los casos está en [docs/pruebas/casos.md](docs/pruebas/casos.md); cada test lleva el identificador de su caso (`TC-U-xx`, `TC-I-xx`, `TC-E-xx`).

| Capa        | Herramienta           | Dónde                | Qué prueba                                                                 |
| ----------- | --------------------- | -------------------- | -------------------------------------------------------------------------- |
| Unitarias   | Vitest                | `src/**/*.test.ts`   | Reglas de dominio, esquemas Zod y utilidades, sin base de datos (99 tests) |
| Integración | Vitest + PostgreSQL   | `tests/integration/` | Los Route Handlers reales contra la base `taskflow_test` (36 tests)        |
| E2E         | Playwright (Chromium) | `tests/e2e/`         | Flujos de usuario en el navegador sobre el build de producción (7 tests)   |

### Requisitos

Node.js 22 o superior, pnpm y Docker (para PostgreSQL). Las dependencias de pruebas están en `devDependencies` de `package.json`, con las versiones exactas en `pnpm-lock.yaml`.

### Preparar el entorno (una vez)

```bash
cp .env.example .env   # si aún no existe
pnpm test:setup
```

`pnpm test:setup` ejecuta [scripts/setup-tests.sh](scripts/setup-tests.sh):

1. instala las dependencias (`pnpm install`);
2. levanta PostgreSQL en Docker (`docker compose up -d --wait db`);
3. crea y migra las bases de pruebas `taskflow_test` y `taskflow_e2e`;
4. descarga Chromium para Playwright.

Los tests **nunca** usan la base de desarrollo `taskflow`: se derivan de `DATABASE_URL` cambiando el nombre de la base, y una salvaguarda aborta si el nombre no termina en `_test` o `_e2e`. Cada test de integración empieza con las tablas vacías.

### Ejecutar

| Comando                 | Qué hace                                                                          |
| ----------------------- | --------------------------------------------------------------------------------- |
| `pnpm test:unit`        | Unitarias (≈1 s)                                                                  |
| `pnpm test:watch`       | Unitarias en modo _watch_                                                         |
| `pnpm test:integration` | Integración contra `taskflow_test` (la crea y migra si hace falta)                |
| `pnpm test:coverage`    | Unitarias + integración con cobertura y umbrales mínimos                          |
| `pnpm test:e2e`         | E2E: compila la app, la sirve en el puerto 3100 contra `taskflow_e2e` y la prueba |
| `pnpm test:e2e:report`  | Abre el último informe de Playwright                                              |
| `pnpm test`             | Las tres capas en orden                                                           |

PostgreSQL tiene que estar en marcha (`pnpm db:up`). La primera ejecución de las E2E tarda más porque compila la aplicación.

### Informes

| Informe                         | Ubicación                             |
| ------------------------------- | ------------------------------------- |
| Cobertura (HTML)                | `tests/reports/coverage/index.html`   |
| Playwright (HTML)               | `tests/reports/playwright/index.html` |
| Trazas y capturas de los fallos | `tests/reports/playwright-artifacts/` |

La cobertura exige al menos un 90 % de líneas en `src/modules/*/domain` y un 80 % en `src/modules/*/server`; si no se alcanza, `pnpm test:coverage` falla.

### Integración continua

[.github/workflows/tests.yml](.github/workflows/tests.yml) ejecuta en GitHub Actions `pnpm check`, las unitarias, la integración con cobertura y las E2E, con un servicio de PostgreSQL 17. Los informes de cobertura y de Playwright se publican como artefactos de cada ejecución.

## Variables de entorno

Todas están documentadas en [.env.example](.env.example).

| Variable                                                                | Obligatoria   | Descripción                                                                                  |
| ----------------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------- |
| `AUTH_SECRET`                                                           | En local      | Secreto para firmar la sesión (mínimo 32 caracteres). En Docker tiene un valor por defecto   |
| `DATABASE_URL`                                                          | Solo en local | Conexión a PostgreSQL. En Docker la construye el compose                                     |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `POSTGRES_PORT` | No            | Credenciales y puerto de la base de datos                                                    |
| `SESSION_MAX_AGE_HOURS`                                                 | No            | Duración de la sesión (8 por defecto)                                                        |
| `SEED_DEMO_DATA` / `SEED_DEMO_PASSWORD`                                 | No            | Datos de demostración en Docker y contraseña del demo                                        |
| `TZ`                                                                    | No            | Zona horaria que define "hoy" y las tareas vencidas (en Docker, `Europe/Madrid` por defecto) |
| `APP_PORT`                                                              | No            | Puerto del host para la app en Docker (3000 por defecto)                                     |

## Stack

Next.js 16 (App Router, Route Handlers), React 19, TypeScript estricto, Material UI 9 y MUI X Charts, TanStack Query, dnd-kit, Prisma 7 con PostgreSQL 17, Auth.js v5 (credenciales, JWT, Argon2id), Zod 4 y pnpm.
