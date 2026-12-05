# Catálogo de casos de prueba (Fase 2)

Casos diseñados a partir de la [estrategia](estrategia.md). Cada caso indica:

- la **funcionalidad** (F01–F20) y, a través de ella, los requisitos de la Actividad 1;
- la **prioridad**, heredada de la funcionalidad;
- la **técnica de diseño** con la que se obtuvo;
- la **entrada o los pasos** y el **resultado esperado**.

**Técnicas:**

| Código | Técnica |
|---|---|
| **CE** | Partición en clases de equivalencia (válidas e inválidas) |
| **VL** | Análisis de valores límite |
| **TD** | Tabla de decisión (combinaciones de condiciones) |
| **TE** | Transición de estados |
| **NEG** | Caso negativo o de seguridad (entradas maliciosas, accesos indebidos) |
| **REG** | Regresión de un defecto real encontrado en la Actividad 1 |

---

## 1. Pruebas unitarias (Vitest) — `TC-U`

Funciones puras, sin base de datos ni red. Los archivos `*.test.ts` van junto al código que prueban.

### 1.1 Reglas de tareas (`task.rules.ts`)

| ID | F | P | Téc. | Entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-U-01 | F06 | P1 | TE | `TODO → DONE` y `IN_PROGRESS → DONE` | `completedAt` = ahora |
| TC-U-02 | F06 | P1 | TE | `DONE → DONE` con fecha previa | Conserva la fecha original |
| TC-U-03 | F06 | P1 | TE | `DONE → TODO` y `DONE → IN_PROGRESS` | `completedAt` = `null` |
| TC-U-04 | F06 | P1 | TE | `TODO → IN_PROGRESS` | `completedAt` sigue en `null` |
| TC-U-05 | F12 | P2 | VL | Fecha límite = ayer, hoy y mañana (no completada) | Vencida solo con ayer: vencer hoy **no** es estar vencida |
| TC-U-06 | F12 | P2 | CE | Fecha pasada con estado `DONE` | No vencida |
| TC-U-07 | F12 | P2 | CE | Sin fecha límite | No vencida |

### 1.2 Esquemas de validación

| ID | F | P | Téc. | Entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-U-08 | F05 | P1 | CE | Alta con solo título y proyecto | Válido; título recortado y descripción en blanco → `null` |
| TC-U-09 | F05 | P1 | VL | Título de 0 (o solo espacios), 1, 200 y 201 caracteres | Inválidos el de 0 y el de 201 |
| TC-U-10 | F05 | P1 | CE | Estado `BLOQUEADA`, prioridad 0 o negativa | Inválidos, con mensaje en español |
| TC-U-11 | F05 | P1 | VL | Fechas `2026-02-28`, `2026-02-29`, `2028-02-29`, `2026-13-01`, `2026-1-5` | Válidas solo las fechas reales con formato `YYYY-MM-DD` |
| TC-U-12 | F05 | P1 | CE | `tagIds` con duplicados; 20 y 21 etiquetas | Duplicados eliminados; 21 inválido |
| TC-U-13 | F05 | P1 | CE | PATCH vacío `{}`; PATCH con `dueDate: null` | Vacío inválido ("Indica al menos un campo"); `null` válido para quitar la fecha |
| TC-U-14 | F07 | P1 | CE | `move` sin vecinas; con vecinas nulas | Válido (soltar en una columna vacía) |
| TC-U-15 | F04 | P1 | CE | Email `"  Ana@Example.COM "` | Normalizado a `ana@example.com` |
| TC-U-16 | F04 | P1 | VL | Contraseña de 7, 8, 128 y 129 caracteres | Válidas solo las de 8 y 128 |
| TC-U-17 | F04 | P1 | CE | Confirmación de contraseña distinta | Error en el campo `confirmPassword` |
| TC-U-18 | F03 | P1 | CE | Login sin contraseña | Inválido |
| TC-U-19 | F16 | P2 | CE | Color `#C97B26`, `azul`, `#abc` | Válido el primero (normalizado a minúsculas); los otros, inválidos |
| TC-U-20 | F18 | P3 | VL | Nombre de etiqueta de 30 y 31 caracteres | Inválido el de 31 |

### 1.3 Filtros y consultas (`task.filters.ts`, `task.query.ts`)

| ID | F | P | Téc. | Entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-U-21 | F15 | P2 | CE | Query vacía | Orden por defecto (creación, descendente) |
| TC-U-22 | F15 | P2 | CE | `priorityId=3&overdue=true&q=  pan ` | Convertidos a número, booleano y texto recortado |
| TC-U-23 | F15 | P2 | NEG | `status=BLOQUEADA&projectId=p1&sort=titulo` | Solo se descartan los parámetros inválidos; se conserva `projectId` |
| TC-U-24 | F15 | P2 | CE | Serializar filtros con valores por defecto, vacíos o `false` | Query vacía |
| TC-U-25 | F15 | P2 | CE | Serializar y volver a parsear unos filtros completos | Ida y vuelta idéntica |
| TC-U-26 | F01 | P1 | NEG | `buildTaskWhere` sin filtros | Siempre incluye `userId` |
| TC-U-27 | F08 | P1 | TD | Combinaciones de proyecto, estado, prioridad y etiqueta | Condiciones combinadas (AND); etiqueta como `tags.some` |
| TC-U-28 | F08 | P1 | TD | `overdue=true` y `overdue=false` | `true` → fecha < hoy (medianoche UTC) y estado ≠ `DONE`; `false` → sin condición |
| TC-U-29 | F08 | P1 | CE | Búsqueda `"árbol"` | OR sobre título y descripción con `mode: insensitive` |
| TC-U-30 | F10 | P2 | CE | Orden por prioridad | Por `priority.value` (catálogo), no por texto |
| TC-U-31 | F10 | P2 | VL | Orden por fecha, ascendente y descendente | Tareas sin fecha al final en ambos sentidos |
| TC-U-32 | F10 | P2 | CE | Cualquier criterio de orden | Desempates estables que terminan en `id` |

### 1.4 Kanban (`position.ts`, `board.ts`)

| ID | F | P | Téc. | Entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-U-33 | F07 | P1 | CE | `positionBetween()` en una columna vacía | `POSITION_STEP` |
| TC-U-34 | F07 | P1 | CE | Insertar al inicio, al final y entre dos tarjetas | Antes de la primera, después de la última y punto medio estricto |
| TC-U-35 | F13 | P2 | VL | Hueco entre vecinas por debajo y por encima de `MIN_POSITION_GAP`; falta una vecina | Renumerar solo si el hueco es menor y existen ambas vecinas |
| TC-U-36 | F13 | P2 | CE | `evenlySpacedPositions(3)` y `(0)` | `[1024, 2048, 3072]` y `[]` |
| TC-U-37 | F07 | P1 | CE | `moveCard` dentro de la misma columna | Reordena sin duplicar ni perder tarjetas |
| TC-U-38 | F07 | P1 | CE | `moveCard` a otra columna | Cambia el estado de la tarjeta y no muta las columnas originales |
| TC-U-39 | F07 | P1 | VL | Índice de destino fuera de rango | Se ajusta al final de la columna |
| TC-U-40 | F07 | P1 | CE | `neighboursOf` en el inicio, el medio, el final y sola | Vecinas correctas, con `null` en los extremos |
| TC-U-41 | F07 | P1 | CE | `findColumn` con el id de una columna | Reconoce la columna (soltar sobre una columna vacía) |

### 1.5 Estadísticas, fechas y rutas

| ID | F | P | Téc. | Entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-U-42 | F11 | P2 | VL | `toPercent(0, 0)`, `(1, 3)`, `(4, 4)` | 0, 33 y 100 (sin dividir entre cero) |
| TC-U-43 | F11 | P2 | VL | `fillMissingDays` en una ventana que cruza de mes y de año | Serie continua de N días terminada en hoy, con 0 en los huecos |
| TC-U-44 | F11 | P2 | CE | Filas fuera de la ventana | Se ignoran |
| TC-U-45 | F12 | P2 | VL | `localDateOnly` a las 23:30 del 31 de diciembre | Devuelve el día local, no el UTC |
| TC-U-46 | F11 | P2 | VL | `addDays` cruzando de mes, de año y un año bisiesto | Fechas correctas |
| TC-U-47 | F02 | P1 | NEG | `safeCallbackUrl` con `https://evil.com`, `//evil.com`, `/\evil.com`, `javascript:` | Ruta por defecto (sin redirección abierta) |
| TC-U-48 | F02 | P1 | CE | `safeCallbackUrl` con `/tasks?status=TODO`, `null`, `/login` | Se conserva la ruta interna; las otras dos → ruta por defecto |

### 1.6 Infraestructura HTTP y configuración

| ID | F | P | Téc. | Entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-U-49 | F09 | P1 | CE | Handler que lanza `NotFoundError` y `ConflictError` | 404 y 409 con su `code` y formato `{ error }` |
| TC-U-50 | F09 | P1 | CE | Handler que lanza un `ZodError` | 400 `VALIDATION_ERROR` con errores por campo |
| TC-U-51 | F09 | P1 | NEG | Handler que lanza un `Error` con un mensaje interno | 500 `INTERNAL_ERROR` sin exponer el mensaje |
| TC-U-52 | F09 | P1 | NEG | `parseBody` con un cuerpo que no es JSON | 400 con mensaje específico |
| TC-U-53 | F09 | P1 | CE | `parseQuery` con valores válidos e inválidos | Valores convertidos, o 400 con detalle por campo |
| TC-U-54 | F09 | P1 | CE | `formErrorsFromApi` con validación, un conflicto asociado a un campo y un error genérico | Errores por campo, error en el campo indicado o mensaje general |
| TC-U-55 | F19 | P3 | CE | `parseEnv` válido; sin `SESSION_MAX_AGE_HOURS` | Válido, con 8 horas por defecto |
| TC-U-56 | F19 | P3 | NEG | URL que no es de PostgreSQL; `AUTH_SECRET` corto; entorno vacío | Error que enumera todas las variables inválidas |

### 1.7 Añadido tras el análisis de cobertura (Fase 4)

| ID | F | P | Téc. | Entrada | Resultado esperado |
|---|---|---|---|---|---|
| TC-U-57 | F05, F07 | P1 | CE | Catálogos de constantes frente a los enums (etiquetas de estado, orden de columnas, criterios de orden, prioridades, ventanas del dashboard, proyecto por defecto) | Cada estado tiene etiqueta y aparece una sola vez en el orden de columnas; prioridades crecientes y con la de por defecto incluida |

---

## 2. Pruebas de integración (Vitest + PostgreSQL `taskflow_test`) — `TC-I`

Los *Route Handlers* se llaman con objetos `Request` reales. La sesión se sustituye en `requireUserId` y la base de datos se vacía antes de cada test (salvo el catálogo de prioridades). Archivos en `tests/integration/`.

**Precondición común:** usuarios A y B creados con factorías. Cuando se indica, A tiene un proyecto, etiquetas y tareas de ejemplo.

### 2.1 Autenticación y registro

| ID | F | P | Téc. | Pasos | Resultado esperado |
|---|---|---|---|---|---|
| TC-I-01 | F04 | P1 | CE | `POST /api/auth/register` válido | 201 sin `passwordHash`; usuario con hash Argon2id y proyecto "Personal" creado |
| TC-I-02 | F04 | P1 | CE | Registro con campos inválidos | 400 con detalle de nombre, email y contraseña |
| TC-I-03 | F04 | P1 | NEG | Registro con un email ya existente, también en mayúsculas | 409 `EMAIL_TAKEN` |
| TC-I-04 | F04 | P1 | NEG | Dos registros simultáneos con el mismo email | Uno 201 y otro 409 (la restricción UNIQUE decide) |
| TC-I-05 | F03 | P1 | CE | `verifyCredentials` con una contraseña correcta, una incorrecta y un email inexistente | Usuario, `null` y `null` |
| TC-I-06 | F02 | P1 | NEG | Endpoints de proyectos, etiquetas, tareas, prioridades y estadísticas sin sesión | 401 `UNAUTHORIZED` en todos |
| TC-I-07 | F02 | P1 | NEG | Sesión de un usuario ya borrado | 401 (`requireUserId` comprueba que el usuario existe) |

### 2.2 Aislamiento entre usuarios (RF-05)

| ID | F | P | Téc. | Pasos | Resultado esperado |
|---|---|---|---|---|---|
| TC-I-08 | F01 | P1 | NEG | B pide `GET`, `PATCH` y `DELETE` sobre un proyecto de A | 404 en los tres; el proyecto de A queda intacto |
| TC-I-09 | F01 | P1 | NEG | B pide `GET`, `PATCH`, `DELETE` y `move` sobre una tarea de A | 404 en todos; la tarea de A queda intacta |
| TC-I-10 | F01 | P1 | NEG | B crea una tarea en un proyecto de A o con etiquetas de A | 404 |
| TC-I-11 | F01 | P1 | NEG | B lista tareas, proyectos, etiquetas y estadísticas | No aparece nada de A |
| TC-I-12 | F01 | P1 | NEG | B usa como vecina en un `move` una tarea de A | 404 |

### 2.3 Tareas

| ID | F | P | Téc. | Pasos | Resultado esperado |
|---|---|---|---|---|---|
| TC-I-13 | F05 | P1 | CE | Crear una tarea con solo título y proyecto | 201; estado `TODO`, prioridad Media (del catálogo), al final de la columna |
| TC-I-14 | F05 | P1 | CE | Crear con todos los campos y etiquetas duplicadas | 201; etiquetas sin duplicar y fecha como `YYYY-MM-DD` |
| TC-I-15 | F05 | P1 | NEG | Crear con una prioridad inexistente | 404 "Prioridad no encontrada" |
| TC-I-16 | F06 | P1 | TE | Crear en `DONE`; PATCH a `TODO`; PATCH a `DONE` dos veces | `completedAt` fijado, limpiado y fijado una vez (se conserva en el segundo `DONE`) |
| TC-I-17 | F05 | P1 | CE | PATCH con `tagIds: []` y `dueDate: null` | Etiquetas y fecha eliminadas |
| TC-I-18 | F09 | P1 | CE | PATCH vacío; query con `sort` inválido | 400 con detalle |
| TC-I-19 | F08 | P1 | TD | Filtrar por proyecto, estado, prioridad y etiqueta, solos y combinados | Exactamente las tareas que cumplen todas las condiciones |
| TC-I-20 | F08 | P1 | VL | `overdue=true` con tareas que vencen ayer, hoy, mañana y una completada que venció ayer | Solo la que venció ayer sin completar |
| TC-I-21 | F08 | P1 | CE | Buscar `ÁRBOL`, `árbol` y `arbol` con una tarea "Árbol" | Las dos primeras la encuentran; `arbol` no (limitación documentada) |
| TC-I-22 | F10 | P2 | CE | Ordenar por prioridad descendente y por fecha en ambos sentidos | Alta > Media > Baja; tareas sin fecha al final en ambos sentidos |
| TC-I-23 | F05 | P1 | CE | `DELETE` de una tarea | 204; deja de aparecer y sus `TaskTag` se borran |

### 2.4 Kanban (`move`)

| ID | F | P | Téc. | Pasos | Resultado esperado |
|---|---|---|---|---|---|
| TC-I-24 | F07 | P1 | CE | Mover al inicio de otra columna (`afterId` = primera) | 200; queda la primera en orden de `position` y cambia de estado |
| TC-I-25 | F07 | P1 | CE | Mover a una columna vacía (sin vecinas) | 200 |
| TC-I-26 | F07 | P1 | NEG | Vecina de otra columna; vecinas en orden inverso | 400 con mensaje específico |
| TC-I-27 | F06 | P1 | TE | Mover a `DONE` y después fuera | `completedAt` fijado y limpiado |
| TC-I-28 | F13 | P2 | VL | Insertar repetidamente entre las mismas dos tarjetas (unas 40 veces) | La columna se renumera y el orden relativo se conserva |

### 2.5 Proyectos, etiquetas, prioridades y estadísticas

| ID | F | P | Téc. | Pasos | Resultado esperado |
|---|---|---|---|---|---|
| TC-I-29 | F16 | P2 | CE | Crear y editar un proyecto | 201 y 200; color normalizado a minúsculas |
| TC-I-30 | F16 | P2 | NEG | Crear y renombrar con un nombre duplicado | 409 `PROJECT_NAME_TAKEN` |
| TC-I-31 | F16 | P2 | CE | Listar con tareas en varios estados | `taskCount` y `doneCount` correctos |
| TC-I-32 | F16 | P2 | CE | Borrar un proyecto con tareas, incluido el último | 204; sus tareas se borran en cascada |
| TC-I-33 | F18 | P3 | CE | CRUD de etiquetas con nombre duplicado | 201, 409 `TAG_NAME_TAKEN`, 200 y 204 |
| TC-I-34 | F18 | P3 | CE | Borrar una etiqueta usada por tareas | 204; las tareas siguen existiendo sin esa etiqueta |
| TC-I-35 | F05 | P1 | CE | `GET /api/priorities` | Tres filas ordenadas por `value`: Baja, Media, Alta |
| TC-I-36 | F11 | P2 | CE | `/api/stats` con datos sembrados (vencidas, próximas, completadas en varios días y una hace 40 días) | Totales, `overdue`, `dueSoon`, porcentajes y serie de 14 días exactos; la de hace 40 días no cuenta |

---

## 3. Pruebas E2E (Playwright) — `TC-E`

La app se sirve contra la base de datos `taskflow_e2e`, con autenticación real y en Chromium. Archivos en `tests/e2e/`.

| ID | F | P | Téc. | Flujo | Resultado esperado |
|---|---|---|---|---|---|
| TC-E-01 | F04, F20 | P1 | CE | Registrarse con un email nuevo | Sesión iniciada y dashboard visible; existe el proyecto "Personal" |
| TC-E-02 | F02, F03 | P1 | NEG | Abrir `/tasks?status=TODO` sin sesión → login con contraseña incorrecta → login correcto | Redirección a `/login?callbackUrl=…`; mensaje genérico de error; al entrar se vuelve a `/tasks?status=TODO` |
| TC-E-03 | F05, F06, F15 | P1 | CE | Crear una tarea con etiqueta y fecha → editarla → marcarla como hecha → borrarla | Aparece en la lista, se actualiza, queda tachada y desaparece tras confirmar |
| TC-E-04 | F08, F15 | P1 | CE | Activar "Solo vencidas" y buscar → recargar | La URL refleja los filtros; tras recargar se conservan y los resultados coinciden |
| TC-E-05 | F07 | P1 | CE | Arrastrar una tarjeta de "Por hacer" a "En progreso" → recargar | La tarjeta sigue en la nueva columna y los contadores se actualizan |
| TC-E-06 | F14 | P2 | NEG | Interceptar `PATCH …/move` con un 500 y arrastrar | La tarjeta vuelve a su columna y aparece el aviso de error |
| TC-E-07 | F17 | P2 | REG | Cerrar sesión desde el menú de usuario | Se llega a `/login` en **el mismo origen** (host y puerto) y `/tasks` vuelve a pedir sesión |

---

## 4. Resumen de cobertura del catálogo

| Prioridad | Funcionalidades | Casos U | Casos I | Casos E |
|---|---|---|---|---|
| P1 | 9 | 35 | 27 | 5 |
| P2 | 8 | 19 | 7 | 2 |
| P3 | 3 | 3 | 2 | — |
| **Total** | **20** | **57** | **36** | **7** |

Todas las funcionalidades P1 y P2 tienen al menos un caso. Las P3 también quedan cubiertas, de forma ligera. Cada caso `TC-x-nn` aparecerá en el nombre del test correspondiente, de modo que el informe de ejecución se pueda contrastar con este catálogo.
