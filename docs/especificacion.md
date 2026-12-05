# Especificación funcional — TaskFlow (nombre provisional)

> Documento inicial de definición del proyecto (Actividad 1). Redactado antes de generar código, como base para los prompts al asistente de IA.

## 1. Descripción

TaskFlow es una aplicación web de gestión de tareas personales. Cada usuario se registra, organiza su trabajo en proyectos, clasifica las tareas por estado, prioridad, fecha límite y etiquetas, y lo visualiza en lista, en tablero kanban y en un panel de métricas. Los datos persisten en una base de datos PostgreSQL que se ejecuta en local con Docker.

### Necesidad que resuelve

Un profesional o estudiante con varios frentes abiertos necesita un único sitio para registrar tareas, ver qué vence pronto y cuánto lleva avanzado cada proyecto, sin la complejidad de herramientas colaborativas pensadas para equipos.

### Usuario objetivo

Usuario individual. No hay colaboración ni roles: cada usuario solo ve y modifica sus propios datos.

## 2. Alcance

### Incluido (MVP)

- Registro, inicio y cierre de sesión con email y contraseña.
- CRUD de proyectos.
- CRUD de tareas, con estado, prioridad, fecha límite y etiquetas.
- CRUD de etiquetas.
- Vista de lista con filtros, búsqueda y ordenación.
- Vista kanban con arrastrar y soltar.
- Dashboard de métricas.
- Ejecución local con un solo comando (`docker compose up --build`).

### Fuera de alcance

- Colaboración, tareas compartidas, roles y permisos entre usuarios.
- Notificaciones (email o push) y recordatorios.
- Actualización en tiempo real (WebSockets).
- Login con proveedores OAuth, recuperación de contraseña y verificación de email.
- Subtareas, adjuntos, comentarios y tareas recurrentes.
- Despliegue en la nube, HTTPS y dominio propio.
- Tests automatizados (unitarios, de integración y de interfaz) y su entorno: son el objeto de la Actividad 2, que parte de esta aplicación. La lógica de negocio se aísla en funciones puras (`domain/`, `task.query.ts`) para facilitarlos.

## 3. Requisitos funcionales

### Autenticación

| ID | Requisito |
|---|---|
| RF-01 | El usuario puede registrarse con nombre, email (único) y contraseña (mínimo 8 caracteres). |
| RF-02 | El usuario puede iniciar sesión con email y contraseña. |
| RF-03 | El usuario puede cerrar sesión. |
| RF-04 | Todas las páginas y endpoints, salvo login y registro, exigen sesión. Un usuario no autenticado se redirige al login (UI) o recibe un `401` (API). |
| RF-05 | Un usuario no puede leer ni modificar recursos de otro usuario. La API responde `404` para no revelar que el recurso existe. |

### Proyectos

| ID | Requisito |
|---|---|
| RF-10 | Crear un proyecto con nombre (obligatorio, único por usuario), descripción y color. |
| RF-11 | Listar los proyectos del usuario, con el número de tareas totales y completadas. |
| RF-12 | Editar y eliminar un proyecto. Eliminarlo borra sus tareas, previa confirmación en la UI. |
| RF-13 | Existe una vista de "todas las tareas" que no filtra por proyecto. Toda tarea pertenece a un proyecto, y al registrarse se crea un proyecto "Personal" por defecto. |

### Tareas

| ID | Requisito |
|---|---|
| RF-20 | Crear una tarea con título (obligatorio, máximo 200 caracteres), descripción, proyecto, estado, prioridad, fecha límite y etiquetas. |
| RF-21 | Estados posibles: `TODO`, `IN_PROGRESS` y `DONE`, con `TODO` por defecto. |
| RF-22 | Las prioridades vienen de un catálogo en base de datos (Baja = 1, Media = 2, Alta = 3), con Media por defecto. El valor numérico define el orden. |
| RF-23 | Editar cualquier campo de una tarea y eliminarla. |
| RF-24 | Al pasar a `DONE` se registra `completedAt`; al salir de `DONE` se limpia. |
| RF-25 | Una tarea está vencida si tiene fecha límite anterior a hoy y no está en `DONE`. Se marca visualmente. |

### Etiquetas

| ID | Requisito |
|---|---|
| RF-30 | Crear, renombrar y eliminar etiquetas (nombre único por usuario, más un color). |
| RF-31 | Una tarea puede tener de 0 a N etiquetas. |

### Vista de lista

| ID | Requisito |
|---|---|
| RF-40 | Lista de tareas filtrable por proyecto, estado, prioridad, etiqueta y "solo vencidas". Los filtros se combinan. |
| RF-41 | Búsqueda de texto en título y descripción. |
| RF-42 | Ordenación por fecha límite, prioridad o fecha de creación, ascendente o descendente. |
| RF-43 | Los filtros se reflejan en la URL (query params), de modo que la vista es enlazable y sobrevive a recargar la página. |

### Vista kanban

| ID | Requisito |
|---|---|
| RF-50 | Tablero con tres columnas, una por estado, para un proyecto o para todos. |
| RF-51 | Arrastrar una tarjeta a otra columna cambia su estado y se persiste. |
| RF-52 | El orden dentro de una columna se puede cambiar arrastrando, y se persiste. |
| RF-53 | Actualización optimista: si la API falla, la tarjeta vuelve a su posición y se muestra un error. |

### Dashboard

| ID | Requisito |
|---|---|
| RF-60 | Indicadores: tareas totales, completadas, en progreso, vencidas y que vencen en los próximos 7 días. |
| RF-61 | Progreso por proyecto (porcentaje de tareas completadas). |
| RF-62 | Gráfico de tareas completadas por día en los últimos 14 días. |

## 4. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 | **Seguridad.** Contraseñas con hash Argon2id (`argon2`). Toda entrada de la API se valida con Zod en el servidor. La autorización se comprueba en cada Route Handler, no solo en el middleware. |
| RNF-02 | **API.** REST con JSON y códigos HTTP coherentes (`200`, `201`, `204`, `400`, `401`, `404`, `409`, `500`). Los errores siguen el formato `{ error: { code, message, details? } }`. |
| RNF-03 | **Tipado.** TypeScript en modo `strict` de extremo a extremo. Los tipos se derivan de Prisma y Zod, sin `any`. |
| RNF-04 | **Usabilidad.** Interfaz responsive (escritorio y móvil) con Material UI, estados de carga y error, y confirmación antes de borrar. Sistema de diseño propio: primary Curious Blue `#3498db`, secondary Brandy Punch `#c97b26`, neutral `#737373`, Roboto Slab para títulos y Open Sans para el cuerpo (detalle en el plan de implementación, sección 8). |
| RNF-05 | **Persistencia.** PostgreSQL gestionado con migraciones de Prisma. Los datos viven en un volumen Docker con nombre, para sobrevivir a recreaciones del contenedor. |
| RNF-06 | **Ejecución.** `docker compose up --build` levanta la aplicación completa en cualquier máquina con Docker, sin instalar Node ni dependencias. Las migraciones se aplican al arrancar el contenedor. La configuración se hace por variables de entorno, con un `.env.example` documentado. El README incluye además las instrucciones para ejecutar sin Docker (`npm`). |
| RNF-07 | **Calidad.** ESLint (con una regla que impone las capas) y Prettier, y TypeScript estricto. La lógica de dominio (vencimiento, `completedAt`, orden kanban, métricas, filtros) se escribe como funciones puras para que se pueda probar en la Actividad 2. |
| RNF-08 | **Sesiones.** Sesión JWT en cookie `httpOnly`, `sameSite=lax` y `secure` cuando se sirve por HTTPS, con caducidad explícita (`maxAge` configurable por variable de entorno, 8 h por defecto). |
| RNF-09 | **Buenas prácticas.** Separación de capas (rutas → servicios → acceso a datos), sin valores mágicos (enums y constantes), funciones pequeñas y nombradas por intención, y manejo de errores centralizado. La estructura de carpetas se define tras inicializar el proyecto. |
| RNF-10 | **Rendimiento.** Las listas de hasta unos 1.000 tareas por usuario responden en menos de 300 ms en un equipo de desarrollo estándar, con índices que cubren los filtros y la ordenación. **Todo el filtrado, la ordenación y la agregación se resuelven en la base de datos**, no en memoria. |

## 5. Stack tecnológico

| Capa | Elección | Justificación |
|---|---|---|
| Framework | Next.js (App Router) y TypeScript | Un solo proyecto para el frontend y la API. |
| API | Route Handlers (`app/api/**/route.ts`) | API REST explícita, documentable y probable con curl. Útil para la Actividad 2. |
| ORM | Prisma | Migraciones y tipos generados. |
| Base de datos | PostgreSQL (en Docker) | Enums nativos, búsqueda sin distinguir mayúsculas (`ILIKE`, también con letras acentuadas), zonas horarias en SQL (`AT TIME ZONE`) y concurrencia real. Sustituye a SQLite (ver la entrada #15 de la bitácora). |
| Autenticación | Auth.js (next-auth v5) con el proveedor Credentials y sesión JWT | Integración nativa con Next.js. Credentials exige la estrategia JWT. Limitación aceptada: un JWT no se puede revocar en el servidor antes de que caduque, y se mitiga con un `maxAge` corto (RNF-08). |
| Validación | Zod | Esquemas compartidos entre cliente y servidor. |
| UI | Material UI (MUI) | Catálogo de componentes completo; ahorra tiempo de maquetación. |
| Gráficos | MUI X Charts (Community, MIT) | Hereda el tema de MUI. Ver la sección 5.1. |
| Arrastrar y soltar | dnd-kit | Librería mantenida, accesible y compatible con React 19. |
| Fechas | date-fns | Ligera y basada en funciones puras. |
| Contenedores | Docker y Docker Compose | Quien evalúa levanta la aplicación con un solo comando. |

### 5.1 Librería de gráficos (decidido: MUI X Charts Community)

Solo se necesitan un gráfico de barras o líneas (RF-62) y barras de progreso (RF-61, resueltas con `LinearProgress` de MUI).

| Opción | Licencia | Ventajas | Inconvenientes |
|---|---|---|---|
| MUI X Charts (Community) | MIT | Hereda el tema de MUI, así que no hay que replicar colores ni tipografía. | Las funciones avanzadas son de pago (no se necesitan). |
| Recharts | MIT | La más usada en React, con API declarativa. | Hay que trasladar a mano los colores del tema de MUI. |

### Nota de seguridad

Auth.js y Next.js han tenido vulnerabilidades. Destaca CVE-2025-29927 en Next.js: un bypass del middleware mediante la cabecera `x-middleware-subrequest`. Por eso se exigen versiones parcheadas actuales y, según RNF-01, la autorización se verifica también en cada handler.

## 6. Modelo de datos preliminar

```
User      (id, name, email UNIQUE, passwordHash, createdAt)
Project   (id, userId → User, name, description?, color, createdAt)      UNIQUE(userId, name)
Task      (id, userId → User, projectId → Project, title, description?,
           status, priorityId → Priority, dueDate?, position, completedAt?, createdAt, updatedAt)
Priority  (id, value UNIQUE, label UNIQUE)                               catálogo global
Tag       (id, userId → User, name, color)                               UNIQUE(userId, name)
TaskTag   (taskId → Task, tagId → Tag)                                   PK(taskId, tagId)
```

- `status` se modela como **enum de Prisma** (`TaskStatus`), no como strings mágicos. En PostgreSQL es un tipo `ENUM` nativo.
- `priority` es una **tabla de catálogo** (`Priority`) con un valor numérico, para poder ordenar y filtrar por prioridad en SQL. Sus filas se insertan en la migración.
- `position` es un número de coma flotante para ordenar dentro de una columna del kanban. Al insertar entre dos tarjetas se usa el punto medio, sin reindexar toda la columna.
- Borrado en cascada: User → Project → Task → TaskTag, y Tag → TaskTag.

## 7. API REST preliminar

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register` | Registro (RF-01). |
| * | `/api/auth/[...nextauth]` | Login y logout (Auth.js). |
| GET / POST | `/api/projects` | Listar y crear proyectos. |
| GET / PATCH / DELETE | `/api/projects/:id` | Ver, editar y eliminar un proyecto. |
| GET / POST | `/api/tasks` | Listar (con filtros, búsqueda y orden por query) y crear tareas. |
| GET / PATCH / DELETE | `/api/tasks/:id` | Ver, editar y eliminar una tarea. |
| PATCH | `/api/tasks/:id/move` | Cambiar estado y posición desde el kanban. |
| GET / POST | `/api/tags` | Listar y crear etiquetas. |
| PATCH / DELETE | `/api/tags/:id` | Editar y eliminar una etiqueta. |
| GET | `/api/stats` | Métricas del dashboard. |

## 8. Distribución y ejecución

El código se entrega en un repositorio de GitHub, que el autor publica, o en un `.zip`. La aplicación se ejecuta en local:

```
git clone <repo> && cd <repo>
cp .env.example .env          # incluye AUTH_SECRET
docker compose up --build     # http://localhost:3000
```

```
docker compose
 ├─ db       (postgres 17, healthcheck, volumen con nombre: persiste entre reinicios)
 ├─ migrate  (tarea única: prisma migrate deploy + seed demo si no existe; espera a que db esté sana)
 └─ app      (imagen mínima con Next.js standalone, usuario sin privilegios, puerto 3000;
              arranca cuando migrate termina correctamente)
```

Las migraciones van en un servicio aparte y no en el arranque de `app`. Así la imagen final no necesita la CLI de Prisma ni las dependencias de desarrollo.

En desarrollo, `docker compose up db` levanta solo la base de datos, y la aplicación corre con `pnpm dev`.

- Se incluye un seed opcional con un usuario demo y datos de ejemplo, para que quien evalúe pueda probar la aplicación sin registrarse.
- La aplicación se sirve por HTTP en `localhost`. La cookie de sesión lleva `secure` solo cuando se sirve por HTTPS (RNF-08).
- Descartado: despliegue en AWS Academy (EC2). La ejecución local con compose cubre el entregable "instrucciones para ejecutar en local" sin depender de sesiones del lab que caducan ni consumir crédito.

## 9. Criterios de aceptación del MVP

1. Un usuario nuevo puede registrarse, crear un proyecto, crear tareas con etiquetas y verlas en lista, en kanban y en el dashboard.
2. Mover una tarjeta en el kanban persiste el cambio tras recargar la página.
3. Los filtros combinados devuelven los resultados correctos y se conservan en la URL.
4. Un segundo usuario no puede acceder a los recursos del primero (comprobado con curl).
5. `docker compose up --build` en una máquina limpia, con solo Docker instalado, levanta la aplicación en `http://localhost:3000` con la base de datos migrada.
6. Los datos persisten tras `docker compose down` y un nuevo `up`.
7. `pnpm check` (lint, formato y tipos) y `pnpm build` pasan sin errores.

## 10. Restricción del proceso

Todo el código lo genera el asistente de IA (Claude Code). El autor especifica, revisa, pide correcciones y documenta, pero no escribe código manualmente. Las interacciones relevantes se registran en una bitácora local (fuera de git) y sus extractos se incluyen en el informe de cada actividad.
