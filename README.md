# TaskFlow

Gestor de tareas personales desarrollado con un asistente de IA (Actividad 1).

- Especificación: [docs/especificacion.md](docs/especificacion.md)
- Plan de implementación: [docs/plan-implementacion.md](docs/plan-implementacion.md)
- Arquitectura: [docs/arquitectura.md](docs/arquitectura.md)
- Bitácora de prompts: [docs/bitacora-prompts.md](docs/bitacora-prompts.md)

## Desarrollo

Requisitos: Node.js 22 o superior, pnpm (la versión está fijada en `package.json`; con Corepack basta `corepack enable`) y Docker (para PostgreSQL).

```bash
cp .env.example .env   # y ajusta AUTH_SECRET
pnpm install           # también genera el cliente de Prisma
pnpm db:up             # PostgreSQL en Docker
pnpm db:migrate        # crea las tablas y el catálogo de prioridades
pnpm db:seed           # opcional: usuario demo con datos de ejemplo
pnpm dev
```

La aplicación queda en http://localhost:3000.

**Usuario demo** (tras `pnpm db:seed`): `demo@taskflow.local`, con la contraseña definida en `SEED_DEMO_PASSWORD` (por defecto `demo1234`).

| Script            | Qué hace                                                        |
| ----------------- | --------------------------------------------------------------- |
| `pnpm dev`        | Servidor de desarrollo                                          |
| `pnpm check`      | Lint + formato + comprobación de tipos                          |
| `pnpm format`     | Formatea el código con Prettier                                 |
| `pnpm build`      | Build de producción                                             |
| `pnpm start`      | Sirve el build de producción                                    |
| `pnpm db:up`      | Levanta PostgreSQL (servicio `db` de Docker Compose)            |
| `pnpm db:down`    | Detiene los contenedores (los datos se conservan en el volumen) |
| `pnpm db:migrate` | Aplica las migraciones (y crea nuevas si cambia el esquema)     |
| `pnpm db:seed`    | Carga los datos de demostración (idempotente)                   |
| `pnpm db:reset`   | Borra la base de datos y la recrea desde las migraciones        |
| `pnpm db:studio`  | Abre Prisma Studio para ver los datos                           |

Las instrucciones para levantar la aplicación completa con Docker Compose se añadirán en el hito de distribución.
