# TaskFlow

Gestor de tareas personales: proyectos, etiquetas, prioridades, lista con filtros, tablero kanban y dashboard. Desarrollado íntegramente con un asistente de IA (Claude Code) como **Actividad 1** del curso de desarrollo con asistentes de IA.

| Documento                                                  | Contenido                                          |
| ---------------------------------------------------------- | -------------------------------------------------- |
| [docs/especificacion.md](docs/especificacion.md)           | Requisitos funcionales y no funcionales            |
| [docs/plan-implementacion.md](docs/plan-implementacion.md) | Modelo de datos, API, vistas, decisiones de diseño |
| [docs/arquitectura.md](docs/arquitectura.md)               | Estructura de carpetas, capas y convenciones       |
| [docs/api.http](docs/api.http)                             | Ejemplos ejecutables de la API REST                |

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
