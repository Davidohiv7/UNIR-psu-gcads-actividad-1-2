# Plan de implementación

Traduce la [especificación](especificacion.md) a vistas, componentes, endpoints, datos y lógica de dominio, ordenados por hitos. Sigue la estructura y las capas de [arquitectura.md](arquitectura.md).

## 1. Modelo de datos (Prisma)

```prisma
enum TaskStatus { TODO  IN_PROGRESS  DONE }

// Catálogo global (no pertenece a ningún usuario). `value` define el orden y permite
// ordenar y filtrar por prioridad en SQL. Las filas se insertan en la propia migración.
model Priority {
  id    Int    @id
  value Int    @unique                 // 1 = baja, 2 = media, 3 = alta
  label String @unique                 // "Baja", "Media", "Alta"
  tasks Task[]
}

model User {
  id           String    @id @default(cuid())
  name         String
  email        String    @unique
  passwordHash String
  createdAt    DateTime  @default(now())
  projects     Project[]
  tasks        Task[]
  tags         Tag[]
}

model Project {
  id          String   @id @default(cuid())
  userId      String
  name        String
  description String?
  color       String               // hex de la paleta de shared/theme
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tasks       Task[]
  @@unique([userId, name])
}

model Task {
  id          String       @id @default(cuid())
  userId      String
  projectId   String
  title       String
  description String?
  status      TaskStatus @default(TODO)
  priorityId  Int
  dueDate     DateTime?                     // fecha sin hora (medianoche UTC)
  position    Float                         // orden dentro de la columna del kanban
  completedAt DateTime?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  user        User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  project     Project    @relation(fields: [projectId], references: [id], onDelete: Cascade)
  priority    Priority   @relation(fields: [priorityId], references: [id], onDelete: Restrict)
  tags        TaskTag[]
  @@index([userId, status, position])
  @@index([userId, dueDate])
  @@index([userId, priorityId])
  @@index([userId, completedAt])
  @@index([projectId])
}

model Tag {
  id        String    @id @default(cuid())
  userId    String
  name      String
  color     String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  tasks     TaskTag[]
  @@unique([userId, name])
}

model TaskTag {
  taskId String
  tagId  String
  task   Task @relation(fields: [taskId], references: [id], onDelete: Cascade)
  tag    Tag  @relation(fields: [tagId], references: [id], onDelete: Cascade)
  @@id([taskId, tagId])
}
```

**Datos de referencia frente a datos de ejemplo:**

- Las tres prioridades son datos de referencia. Se insertan con SQL dentro de la migración, así existen en cualquier entorno aunque no se ejecute el seed.
- El código no usa números sueltos. Las únicas referencias a prioridades están en `modules/tasks/domain/priority.ts`, como `PRIORITY_VALUE = { LOW: 1, MEDIUM: 2, HIGH: 3 } as const`, y se usan para el valor por defecto y en los tests. Las etiquetas visibles salen de la tabla (`GET /api/priorities`).

**Seed** (`prisma/seed.ts`): un usuario demo (`demo@taskflow.local`), 3 proyectos, 5 etiquetas y unas 25 tareas con estados, prioridades y fechas variadas. Algunas estarán vencidas y otras completadas en los últimos 14 días, para que el dashboard tenga datos.

## 2. API REST

### Convenciones

- **Formato.** JSON. Las fechas van en ISO 8601. `dueDate` se envía como `YYYY-MM-DD`.
- **Autenticación.** Todas las rutas, salvo `register` y las de Auth.js, exigen sesión. Si no la hay, responden `401`.
- **Errores.** Siguen el formato `{ "error": { "code", "message", "details?" } }`.

| HTTP | `code` | Cuándo |
|---|---|---|
| 400 | `VALIDATION_ERROR` | El body o la query no cumplen el esquema Zod. `details` lleva los errores por campo |
| 401 | `UNAUTHORIZED` | No hay sesión |
| 404 | `NOT_FOUND` | El recurso no existe o es de otro usuario (RF-05) |
| 409 | `EMAIL_TAKEN`, `PROJECT_NAME_TAKEN`, `TAG_NAME_TAKEN` | Conflictos de negocio |
| 500 | `INTERNAL_ERROR` | Error no controlado. Se registra en el log sin exponer detalles |

### Endpoints

| Método y ruta | Entrada | Respuesta | Errores | RF |
|---|---|---|---|---|
| `POST /api/auth/register` | `{ name, email, password }` | `201 { id, name, email }`. Crea también el proyecto "Personal" | 400, 409 `EMAIL_TAKEN` | 01, 13 |
| `* /api/auth/[...nextauth]` | Auth.js (login con credenciales, logout, sesión, csrf) | Cookie de sesión JWT | — | 02, 03 |
| `GET /api/projects` | — | `200 Project[]`, con `taskCount` y `doneCount` | — | 11 |
| `POST /api/projects` | `{ name, description?, color }` | `201 Project` | 400, 409 `PROJECT_NAME_TAKEN` | 10 |
| `GET /api/projects/:id` | — | `200 Project` | 404 | 11 |
| `PATCH /api/projects/:id` | Parcial de `{ name, description, color }` | `200 Project` | 400, 404, 409 | 12 |
| `DELETE /api/projects/:id` | — | `204`. Borra también sus tareas. Se permite borrar el último proyecto | 404 | 12 |
| `GET /api/priorities` | — | `200 Priority[]`, ordenadas por `value` | — | 22 |
| `GET /api/tasks` | Query: `projectId`, `status`, `priorityId`, `tagId`, `overdue=true`, `q`, `sort=dueDate\|priority\|createdAt\|position`, `order=asc\|desc` | `200 Task[]`, con `priority { id, value, label }`, `tags[]` y `project { id, name, color }` | 400 | 40–42 |
| `POST /api/tasks` | `{ title, description?, projectId, status?, priorityId?, dueDate?, tagIds? }` | `201 Task` | 400, 404 (proyecto, prioridad o etiqueta inexistentes o ajenos) | 20–22, 31 |
| `GET /api/tasks/:id` | — | `200 Task` | 404 | 23 |
| `PATCH /api/tasks/:id` | Parcial de lo anterior. `tagIds` reemplaza el conjunto | `200 Task` | 400, 404 | 23, 24 |
| `DELETE /api/tasks/:id` | — | `204` | 404 | 23 |
| `PATCH /api/tasks/:id/move` | `{ status, beforeId?, afterId? }` (tarjetas vecinas en la columna destino) | `200 Task` | 400, 404 | 51, 52 |
| `GET /api/tags` | — | `200 Tag[]`, con `taskCount` | — | 30 |
| `POST /api/tags` | `{ name, color }` | `201 Tag` | 400, 409 `TAG_NAME_TAKEN` | 30 |
| `PATCH /api/tags/:id` | Parcial de `{ name, color }` | `200 Tag` | 400, 404, 409 | 30 |
| `DELETE /api/tags/:id` | — | `204`. Quita la etiqueta de sus tareas | 404 | 30 |
| `GET /api/stats` | — | `200 { totals, projects[], completedPerDay[] }` (ver la sección 4) | — | 60–62 |

Decisiones de diseño:

- **`move` recibe los vecinos, no la posición.** El cliente envía entre qué tarjetas queda la que se mueve, y el servidor calcula `position`. Así el cliente no impone valores numéricos y el servidor valida que los vecinos sean del mismo usuario y de la misma columna.
- **Todo el filtrado, la ordenación y los conteos se hacen en la base de datos**, nunca en memoria:
  - `where` y `orderBy` de Prisma se construyen a partir de los filtros validados por Zod (`buildTaskWhere` y `buildTaskOrderBy` en el repositorio).
  - La prioridad se ordena con `orderBy: { priority: { value } }`, gracias a la tabla `Priority`.
  - "Vencidas" se traduce a `dueDate < hoy AND status != DONE`.
  - Para la ordenación por `dueDate` se usa `nulls: 'last'`, de modo que las tareas sin fecha van al final.
  - Los contadores salen de `_count` y `groupBy`.
- **El usuario puede quedarse sin proyectos.** Se permite borrar el último. Mientras no tenga ninguno, las vistas que lo necesitan muestran la pantalla `NoProjectsScreen` (ver la sección 3), y `POST /api/tasks` responde `404` si el proyecto no existe.
- **Al cambiar `status`, el servidor ajusta `completedAt` (RF-24)** aplicando una regla de dominio, tanto en `PATCH` como en `move`. El cliente nunca envía `completedAt`.

## 3. Vistas

Grupo `(public)`. Si el usuario ya tiene sesión, se le redirige a `/dashboard`.

| Ruta | Contenido | Componentes |
|---|---|---|
| `/login` | Formulario de email y contraseña. Muestra un error si las credenciales no son válidas y enlaza al registro | `AuthCard`, `LoginForm` |
| `/register` | Nombre, email, contraseña y confirmación. Tras registrarse inicia sesión y redirige a `/dashboard` | `AuthCard`, `RegisterForm` |

Grupo `(private)`. Sin sesión, `proxy.ts` redirige a `/login`, y cada endpoint vuelve a verificar la sesión (RNF-01).

| Ruta | Contenido | Componentes |
|---|---|---|
| `layout.tsx` | Estructura común: barra superior con el título y el menú de usuario (cerrar sesión), y menú lateral de navegación. En móvil, el menú lateral es un cajón temporal | `AppShell`, `TopBar`, `Sidebar`, `UserMenu` |
| `/` | Redirige a `/dashboard` | — |
| `/dashboard` | Cinco indicadores, progreso por proyecto y gráfico de completadas por día | `StatCards`, `ProjectProgressList`, `CompletedPerDayChart` |
| `/tasks` | Filtros sincronizados con la URL y lista de tareas. Permite marcar como hecha, editar, borrar y crear | `PageHeader`, `TaskFilters`, `TaskList`, `TaskListItem`, `TaskFormDialog`, `ConfirmDialog`, `EmptyState` |
| `/board` | Selector de proyecto (todos o uno) y tres columnas con arrastrar y soltar. Al hacer clic en una tarjeta se abre la edición | `ProjectSelect`, `KanbanBoard`, `KanbanColumn`, `KanbanCard`, `TaskFormDialog` |
| `/projects` | Cuadrícula de proyectos con color, contadores y progreso. Permite crear, editar y borrar (avisando de que se borran sus tareas) | `ProjectGrid`, `ProjectCard`, `ProjectFormDialog`, `ConfirmDialog` |
| `/tags` | Lista de etiquetas con color y número de tareas. Permite crear, editar y borrar | `TagList`, `TagFormDialog`, `ConfirmDialog` |

Todas las vistas privadas muestran un estado de carga (`Skeleton`), un estado de error con botón de reintento y un estado vacío.

**Sin proyectos (`NoProjectsScreen`).** Si el usuario no tiene ningún proyecto, `/tasks`, `/board` y `/projects` sustituyen su contenido por una pantalla de bienvenida. Esa pantalla:

- explica que las tareas se organizan en proyectos;
- describe en tres pasos cómo empezar: crear un proyecto, añadir tareas y moverlas en el tablero;
- ofrece un botón "Crear mi primer proyecto" que abre `ProjectFormDialog`.

El dashboard muestra los indicadores a 0, con un enlace a esa pantalla.

## 4. Componentes

### `shared/ui`: genéricos, sin conocimiento de dominio

| Componente | Responsabilidad |
|---|---|
| `AppShell` | Compone `TopBar`, `Sidebar` y el área de contenido, y gestiona el cajón en móvil |
| `TopBar`, `UserMenu` | Título, botón de menú en móvil y menú de usuario con cierre de sesión |
| `Sidebar` | Navegación con el ítem activo según la ruta |
| `PageHeader` | Título de la página y acciones (por ejemplo "Nueva tarea") |
| `ConfirmDialog` | Confirmación genérica para acciones destructivas |
| `EmptyState`, `ErrorState` | Mensajes con acción opcional |
| `ColorPicker` | Selector de color entre las opciones de la paleta del tema |
| `NotificationProvider` + `useNotify` | Avisos tipo snackbar para éxito y error |
| `Providers` | `AppRouterCacheProvider` (MUI), `ThemeProvider`, `QueryClientProvider` y `NotificationProvider` |

### `modules/*/ui`: de dominio

| Módulo | Componentes | Hooks (TanStack Query) |
|---|---|---|
| auth | `AuthCard`, `LoginForm`, `RegisterForm` | `useRegister` |
| projects | `ProjectGrid`, `ProjectCard`, `ProjectFormDialog`, `ProjectSelect`, `NoProjectsScreen` | `useProjects`, `useCreateProject`, `useUpdateProject`, `useDeleteProject` |
| tags | `TagList`, `TagFormDialog`, `TagChips`, `TagSelect` | `useTags`, `useCreateTag`, `useUpdateTag`, `useDeleteTag` |
| tasks | `TaskFilters`, `TaskList`, `TaskListItem`, `TaskFormDialog`, `PriorityChip`, `PrioritySelect`, `DueDateLabel` | `useTasks(filters)`, `usePriorities` (caché de larga duración, porque es un catálogo), `useCreateTask`, `useUpdateTask`, `useDeleteTask`, `useTaskFilters` (filtros ↔ URL) |
| board | `KanbanBoard`, `KanbanColumn`, `KanbanCard` | `useMoveTask`, con actualización optimista y rollback (RF-53) |
| stats | `StatCards`, `ProjectProgressList`, `CompletedPerDayChart` | `useStats` |

**Claves de caché e invalidación:**

| Clave | Se invalida al modificar |
|---|---|
| `['projects']` | proyectos y tareas (cambian los contadores) |
| `['tasks', filters]` | tareas, proyectos y etiquetas |
| `['tags']` | etiquetas y tareas |
| `['stats']` | tareas y proyectos |

## 5. Servidor

| Archivo | Funciones |
|---|---|
| `shared/server/env.ts` | Valida las variables de entorno con Zod al arrancar (`DATABASE_URL`, `AUTH_SECRET`, `SESSION_MAX_AGE_HOURS`). La zona horaria es la del proceso (`TZ`), según la decisión 1 |
| `shared/server/db.ts` | Instancia única de `PrismaClient`, reutilizada entre recargas en desarrollo |
| `shared/server/auth.ts` | Auth.js con el proveedor Credentials, sesión JWT con `maxAge`, callbacks que añaden `user.id` y páginas personalizadas |
| `shared/server/session.ts` | `requireUserId()`: devuelve el id del usuario o lanza `UnauthorizedError` |
| `shared/server/http/errors.ts` | `AppError` y sus subclases (`ValidationError`, `UnauthorizedError`, `NotFoundError`, `ConflictError`) |
| `shared/server/http/handler.ts` | `withErrorHandling(handler)`: convierte las excepciones en `{ error }` con el código HTTP. `parseBody` y `parseQuery` validan con Zod |
| `modules/auth/server` | `auth.service.register()`, que hashea la contraseña con Argon2id y crea el usuario más el proyecto "Personal" en una transacción; `verifyCredentials()` |
| `modules/projects/server` | El servicio implementa `list`, `get`, `create`, `update` y `remove`. El repositorio filtra siempre por `userId` |
| `modules/tasks/server` | `priority.repository` lista el catálogo. El servicio de tareas implementa `list(filters)`, `get`, `create`, `update`, `remove` y `move`, y aplica `resolveCompletedAt` y `positionBetween`. El repositorio filtra siempre por `userId` |
| `modules/tags/server` | El servicio implementa `list`, `create`, `update` y `remove` |
| `modules/stats/server` | El servicio implementa `getStats(userId)`. Los totales salen de `count` y `groupBy` por estado y el progreso por proyecto de `groupBy` por proyecto y estado, todo en la BD. Las completadas por día se agrupan con una consulta SQL (`$queryRaw` con `date("completedAt" AT TIME ZONE $tz)`, parametrizada) acotada a la ventana de 14 días |

## 6. Dominio puro

La lógica de negocio se aísla en funciones puras, sin BD ni React. Los tests automatizados quedan fuera de la Actividad 1, porque son el objeto de la Actividad 2; la última columna recoge los casos que conviene cubrir.

| Archivo | Funciones | Casos a cubrir (Actividad 2) |
|---|---|---|
| `tasks/domain/task.rules.ts` | `isOverdue(task, today)` (para marcar visualmente una tarea en la UI, no para filtrar), `resolveCompletedAt(prev, next, now)` | Bordes de fecha (vence hoy no es vencida), entrada y salida de `DONE` |
| `tasks/domain/task.schemas.ts` | `createTaskSchema`, `updateTaskSchema`, `taskFiltersSchema` | Título vacío o de más de 200 caracteres, enums inválidos, parseo de la query |
| `tasks/server/task.query.ts` | `buildTaskWhere(userId, filters, today)`, `buildTaskOrderBy(sort, order)` (funciones puras que generan objetos de Prisma) | Combinaciones de filtros, "vencidas", búsqueda, orden por prioridad mediante la relación, nulos al final |
| `board/domain/position.ts` | `positionBetween(before?, after?)`, `POSITION_STEP` | Columna vacía, insertar al inicio, al final y entre dos tarjetas |
| `stats/domain/stats.calc.ts` | `fillMissingDays(rows, today, days)`, que solo completa con 0 los días sin filas porque la BD no devuelve días vacíos; `toPercent(done, total)` | Días sin datos a 0, ventana de 14 días, porcentaje con 0 tareas |
| `auth/domain/auth.schemas.ts` | `registerSchema` | Email inválido, contraseña corta y confirmación distinta |

## 7. Hitos

En cada hito, el asistente verifica con `pnpm check` (lint, formato y tipos) y `pnpm build`. Después entrega los comandos de prueba al autor, que prueba y aprueba antes del commit (ver la entrada #10 de la bitácora). Si un hito añade dependencias, el autor ejecuta `pnpm install`, porque el sandbox del asistente no puede.

| Hito | Contenido | Cómo lo prueba el autor |
|---|---|---|
| **2. Base** | TypeScript más estricto (`noUncheckedIndexedAccess`). Prettier, con `eslint-config-prettier`. MUI (`@mui/material`, `@mui/material-nextjs`, `@emotion/*`) con el tema de la sección 8, las fuentes de `@fontsource-variable` y `Providers`. TanStack Query. `shared/server/env.ts`, `http/errors.ts` y `handler.ts`. `.env.example` | `pnpm check`, `pnpm dev`: la página se ve con el tema de MUI |
| **3. Datos** | `docker-compose.yml` con el servicio `db` (PostgreSQL, healthcheck y volumen). Prisma (esquema de la sección 1), primera migración con las prioridades, `db.ts` y seed. Scripts `db:up`, `db:migrate`, `db:seed` y `db:studio` | `pnpm db:up`, `pnpm db:migrate`, `pnpm db:seed` y `pnpm db:studio` para ver los datos |
| **4. Autenticación** | Auth.js, `/api/auth/register`, `proxy.ts`, páginas de login y registro, `AppShell` con el menú lateral y páginas privadas provisionales | Registrarse, iniciar sesión, navegar, cerrar sesión y comprobar que `/tasks` sin sesión redirige a `/login` |
| **5. API** | Endpoints de proyectos, etiquetas, tareas, `move` y stats, con sus servicios, repositorios, esquemas y reglas de dominio. `docs/api.http` con ejemplos | Peticiones de `docs/api.http` o curl. Con dos usuarios, comprobar el `404` cruzado |
| **6. Interfaz** | `/projects`, `/tags` y `/tasks` con filtros en la URL, formularios y confirmaciones | Flujo completo en el navegador, más recargar una URL con filtros |
| **7. Kanban** | `/board` con dnd-kit, movimiento optimista con rollback | Arrastrar entre columnas y dentro de una, recargar y ver que persiste. Simular un fallo de la API |
| **8. Dashboard** | `/dashboard` con indicadores, progreso y gráfico (MUI X Charts) | Revisar las cifras contra los datos del seed |
| **9. Docker** | `Dockerfile` multi-stage con pnpm y salida *standalone*, servicio `app` en `docker-compose.yml` que depende de `db` sana, entrypoint con `prisma migrate deploy` y seed opcional, README final | `docker compose up --build` en limpio; `down` y `up` conservan los datos |
| **10. Informe** | Capturas, extractos de la bitácora, análisis y conclusiones, exportado a PDF | Revisión del autor |

## 8. Sistema de diseño

Definido por el autor. Se implementa en `shared/theme/`: `palette.ts` contiene las escalas como constantes y `theme.ts` las aplica con `createTheme` de MUI.

### Colores

| Escala | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Primary** (Curious Blue, base 500) | `#f2f8fe` | `#e4f1fc` | `#c4e3fc` | `#94cefb` | `#5cb5f7` | **`#3498db`** | `#2584c1` | `#1e699a` | `#1c5881` | `#204967` | `#102f45` |
| **Secondary** (Brandy Punch, base 600) | `#fff8ee` | `#ffedd6` | `#ffd9a7` | `#ffc47b` | `#ffb15c` | `#f39e49` | **`#c97b26`** | `#a46011` | `#854c03` | `#6a4117` | `#3d2102` |
| **Neutral** | Base `#737373`. Para el resto de la escala se usa el `grey` de MUI, que es neutro y del que `#737373` es su tono 600 | | | | | | | | | | |

Correspondencia con la paleta de MUI (según la decisión 4):

| Token de MUI | Primary | Secondary |
|---|---|---|
| `light` | 500 `#3498db` (color de marca, para acentos) | 600 `#c97b26` (color de marca, para acentos) |
| `main` | 700 `#1e699a` | 700 `#a46011` |
| `dark` | 800 `#1c5881` | 800 `#854c03` |
| `contrastText` | `#ffffff` | `#ffffff` |

- `text.secondary` es `#737373`, el neutral.
- El fondo de la app es el tono 50 de primary (`#f2f8fe`) y las superficies son blancas.
- Los colores de proyectos y etiquetas se eligen en `ColorPicker` entre los tonos 500 a 700 de ambas escalas más unos pocos complementarios, para mantener la coherencia.
- Prioridades: Baja usa el neutral, Media primary y Alta secondary.

**Contraste (WCAG AA, 4,5:1 para texto normal).** El texto blanco sobre los colores base no alcanza el mínimo:

| Fondo | Contraste con blanco | AA |
|---|---|---|
| Primary 500 `#3498db` | 3,2:1 | No |
| Primary 600 `#2584c1` | 4,1:1 | No |
| Primary 700 `#1e699a` | 5,9:1 | Sí |
| Secondary 600 `#c97b26` | 3,3:1 | No |
| Secondary 700 `#a46011` | 4,9:1 | Sí |

### Tipografía

| Uso | Fuente | Aplicación en MUI |
|---|---|---|
| Títulos | **Roboto Slab** (serif, variable) | `h1` a `h6` |
| Cuerpo | **Open Sans** (sans serif, variable) | `body1`, `body2`, `button`, `caption` y el resto |

Las fuentes se instalan con `@fontsource-variable/roboto-slab` y `@fontsource-variable/open-sans`, que las autoalojan desde `node_modules`. No se usa `next/font/google` porque descarga las fuentes de Google durante el build, y eso fallaría en un `docker build` sin red o en el sandbox del asistente.

## 9. Decisiones a confirmar

1. ✅ **Zona horaria de "hoy": la hora local del servidor.** Decidido por el autor. "Hoy", "vencida" y el día de cada tarea completada se calculan con la zona horaria del proceso del servidor:
   - **Node** la toma de la variable estándar `TZ` y, si no existe, de la zona del sistema operativo.
   - **PostgreSQL** recibe el nombre IANA de esa zona (`Intl.DateTimeFormat().resolvedOptions().timeZone`) como parámetro y agrupa con `AT TIME ZONE`, que tiene en cuenta los cambios de horario de verano.
   - **En local** coincide con la zona del equipo, sin configuración.
   - **En Docker** el contenedor está en UTC por defecto, así que `docker-compose.yml` define `TZ` (configurable en `.env`).
   - No hace falta código de conversión de zonas ni la variable `APP_TIMEZONE`, y desaparece la limitación del cambio de horario.2. ✅ **Se puede borrar el último proyecto.** Decidido por el autor. Cuando el usuario no tiene proyectos, se muestra una pantalla que explica cómo crear uno (`NoProjectsScreen`, sección 3). Al registrarse se sigue creando "Personal" (RF-13).
3. ✅ **Hash de contraseñas con `argon2` (Argon2id).** Decidido por el autor; es el algoritmo que recomienda OWASP.
   - Al ser un módulo nativo, hay que aprobar su script de build en pnpm (`pnpm approve-builds`) al instalarlo, en el hito 4.
   - En Docker, la imagen debe compilarlo o descargar su binario precompilado para la arquitectura del contenedor. Se resuelve en el hito 9: dependencias instaladas dentro de la propia imagen, no copiadas desde el host.
   - La configuración de Argon2id (memoria, iteraciones y paralelismo) va en constantes con nombre.
4. ✅ **El `main` de MUI usa el tono 700.** Decidido por el autor. `#1e699a` y `#a46011` cumplen AA con texto blanco. Los colores de marca (`#3498db` y `#c97b26`) quedan como `light` y se usan en acentos sin texto encima: iconos, bordes, gráficos y el indicador de navegación activo.
5. ✅ **Base de datos: PostgreSQL en lugar de SQLite.** Decidido por el autor para resolver la búsqueda.
   - **Mayúsculas.** Con `mode: 'insensitive'` (`ILIKE`), la búsqueda ignora mayúsculas también en letras acentuadas: "Árbol" encuentra "árbol".
   - **Acentos.** No los ignora: "arbol" no encuentra "árbol". Para eso haría falta la extensión `unaccent`, que queda fuera del MVP.
   - **Docker en desarrollo.** PostgreSQL corre en Docker también durante el desarrollo (`pnpm db:up`).
