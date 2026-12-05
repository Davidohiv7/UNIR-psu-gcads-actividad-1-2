# Estrategia de pruebas — Análisis y priorización (Fase 1)

Identifica las funcionalidades de TaskFlow que requieren validación, las prioriza por riesgo e impacto y asigna cada una al nivel de prueba más adecuado. Es la base del catálogo de casos (`casos.md`, Fase 2). Plan general: [plan-pruebas.md](../plan-pruebas.md).

## 1. Método de priorización

Cada funcionalidad se puntúa en dos ejes, del 1 al 3:

| Eje | 1 | 2 | 3 |
|---|---|---|---|
| **Impacto** si falla | Molestia visual o de usabilidad | Dato incorrecto o una función clave no disponible | Fuga de datos entre usuarios, pérdida de datos o acceso indebido |
| **Probabilidad** de fallo | Lógica simple y estable | Varias ramas o casos límite | Lógica compleja, concurrencia, fechas y zonas horarias, o integración entre capas |

**Riesgo = impacto × probabilidad** (de 1 a 9). La prioridad se asigna así:

- **P1 (crítica):** riesgo de 6 o más, o impacto 3. Debe cubrirse en al menos dos niveles cuando sea posible.
- **P2:** riesgo de 3 a 4.
- **P3:** riesgo de 2 o menos.

## 2. Inventario y matriz de riesgo

| ID | Funcionalidad | Requisitos | Imp. | Prob. | Riesgo | Prioridad | Por qué |
|---|---|---|---|---|---|---|---|
| F01 | Aislamiento de datos entre usuarios (404 en recursos ajenos) | RF-05, RNF-01 | 3 | 2 | 6 | **P1** | Una fuga expone tareas de otros usuarios; cada repositorio debe filtrar por `userId` |
| F02 | Protección de rutas y API (401, redirección a `/login`, `callbackUrl` seguro) | RF-04, RNF-01 | 3 | 2 | 6 | **P1** | Acceso sin sesión o redirecciones abiertas a otros dominios |
| F03 | Inicio de sesión con credenciales (Argon2id, mensaje genérico) | RF-02 | 3 | 2 | 6 | **P1** | Puerta de entrada; no debe revelar si un email existe |
| F04 | Registro (validación, email único sin distinguir mayúsculas, proyecto "Personal") | RF-01, RF-13 | 3 | 2 | 6 | **P1** | Duplicados o cuentas mal creadas; incluye una carrera entre registros simultáneos |
| F05 | Alta y edición de tareas (validación, prioridad por defecto, etiquetas propias) | RF-20 a RF-23, RF-31 | 2 | 3 | 6 | **P1** | Muchos campos opcionales, esquemas Zod y referencias a proyecto, prioridad y etiquetas |
| F06 | `completedAt` según el estado | RF-24 | 2 | 3 | 6 | **P1** | Transiciones de estado; alimenta las estadísticas |
| F07 | Movimiento del kanban (vecinas, columna destino, orden) | RF-51, RF-52 | 2 | 3 | 6 | **P1** | Cálculo de posiciones, validaciones cruzadas y renumeración |
| F08 | Filtros combinados y búsqueda en la BD | RF-40, RF-41 | 2 | 3 | 6 | **P1** | Combinatoria de filtros; "vencidas" depende de la fecha y el estado |
| F09 | Formato de errores de la API y validación de entrada | RNF-02 | 2 | 3 | 6 | **P1** | Transversal a todos los endpoints; el cliente depende del formato |
| F10 | Ordenación (prioridad por catálogo, fechas con nulos al final, desempates) | RF-42 | 2 | 2 | 4 | P2 | Orden incorrecto, sin pérdida de datos |
| F11 | Estadísticas (totales, progreso, completadas por día en la zona del servidor) | RF-60 a RF-62 | 2 | 2 | 4 | P2 | Fechas y zonas horarias; agregación en SQL |
| F12 | Marca de tarea vencida | RF-25 | 2 | 2 | 4 | P2 | Límite "vence hoy"; comparación de fechas sin hora |
| F13 | Renumeración de posiciones del kanban | RF-52 | 2 | 2 | 4 | P2 | Caso raro (huecos menores de 1e-6) pero con efecto en el orden |
| F14 | Actualización optimista y *rollback* del kanban | RF-53 | 2 | 2 | 4 | P2 | Estado local frente a estado del servidor en el cliente |
| F15 | Filtros reflejados en la URL (parseo y serialización) | RF-43 | 1 | 3 | 3 | P2 | Parámetros inválidos o editados a mano |
| F16 | Proyectos: CRUD, nombre único, contadores y borrado en cascada | RF-10 a RF-12 | 2 | 2 | 4 | P2 | La cascada borra tareas; nombre único por usuario |
| F17 | Cierre de sesión que vuelve a `/login` en el mismo host y puerto | RF-03 | 2 | 2 | 4 | P2 | Regresión de un bug real de la Actividad 1 (Docker) |
| F18 | Etiquetas: CRUD, nombre único y desvinculación al borrar | RF-30, RF-31 | 1 | 2 | 2 | P3 | Lógica sencilla |
| F19 | Validación de variables de entorno | RNF-06 | 1 | 2 | 2 | P3 | Falla al arrancar con un mensaje claro |
| F20 | Pantalla sin proyectos y estados vacíos y de error | RF-13, RNF-04 | 1 | 1 | 1 | P3 | Visual; se cubre de paso en las E2E |

**Resumen:** 9 funcionalidades P1, 8 P2 y 3 P3.

## 3. Asignación por nivel

Criterio: cada comportamiento se prueba en el nivel **más bajo que puede verificarlo** (más rápido y estable), y sube de nivel solo lo que depende de la integración real.

| ID | Unitario (Vitest) | Integración (Vitest + BD) | E2E (Playwright) |
|---|---|---|---|
| F01 | — | ● 404 en lectura, edición, borrado y `move` de recursos ajenos | — |
| F02 | ● `safeCallbackUrl` | ● 401 sin sesión en cada grupo de endpoints | ● redirección a `/login` y vuelta a la página pedida |
| F03 | ● `loginSchema` | — (la sesión se sustituye en esta capa) | ● credenciales válidas e inválidas |
| F04 | ● `registerSchema` y `registerFormSchema` | ● 201, 400, 409 (con el email en mayúsculas) y proyecto "Personal" | ● alta de cuenta e inicio de sesión automático |
| F05 | ● `createTaskSchema` y `updateTaskSchema` | ● alta con valores por defecto, etiquetas y 404 de referencias ajenas | ● crear y editar desde el diálogo |
| F06 | ● `resolveCompletedAt` | ● PATCH y `move` fijan y limpian `completedAt` | ● marcar como hecha desde la lista |
| F07 | ● `positionBetween`, `moveCard`, `neighboursOf` | ● validación de vecinas y orden resultante | ● arrastrar y comprobar que persiste tras recargar |
| F08 | ● `buildTaskWhere`, `taskFiltersSchema` | ● resultados reales de filtros combinados y búsqueda con acentos | ● filtro "solo vencidas" |
| F09 | ● `withErrorHandling`, `parseBody`, `parseQuery`, `formErrorsFromApi` | ● formato de error en respuestas reales (400, 404, 409) | — |
| F10 | ● `buildTaskOrderBy` | ● orden real por prioridad y fecha | — |
| F11 | ● `fillMissingDays`, `toPercent` | ● `/api/stats` contra datos sembrados | — |
| F12 | ● `isOverdue` | (incluida en F08) | — |
| F13 | ● `needsRebalance`, `evenlySpacedPositions` | ● renumeración tras inserciones repetidas | — |
| F14 | — | — | ● *rollback* con la respuesta de la API interceptada |
| F15 | ● `parseTaskFilters`, `serializeTaskFilters` | — | ● recargar conserva los filtros |
| F16 | ● `createProjectSchema` | ● 409 por nombre duplicado, contadores y cascada | — |
| F17 | — | — | ● el cierre de sesión vuelve a `/login` en el mismo origen |
| F18 | ● `createTagSchema` | ● CRUD y desvinculación | — |
| F19 | ● `parseEnv` | — | — |
| F20 | — | — | ● de paso, en el flujo de registro y de proyectos |

Todas las P1 quedan cubiertas en **al menos dos niveles**, salvo F01 y F09:

- **F01 (aislamiento)** solo es verificable de forma fiable con la base de datos real.
- **F09 (formato de errores)** combina unitario e integración.

## 4. Objetivos y criterios de salida

| Objetivo | Medida |
|---|---|
| Cobertura de las prioridades | 100 % de las P1 y P2 con al menos un caso; P3 según el esfuerzo disponible |
| Cobertura de código (unitario + integración) | ≥ 90 % de líneas en `modules/*/domain` y ≥ 80 % en `modules/*/server` |
| Estabilidad | Las tres capas en verde en dos ejecuciones seguidas, sin tests intermitentes |
| Tiempo | Unitarios < 10 s; integración < 60 s; E2E < 3 min |
| Reproducibilidad | `scripts/setup-tests.sh` y las instrucciones del README bastan en una máquina limpia con Node, pnpm y Docker |

**Criterio de entrada:** la aplicación de la Actividad 1 compila y funciona (rama `main`, commit `673f5af`).

**Criterio de salida:** todos los objetivos anteriores cumplidos, con las evidencias (logs, informes de cobertura y de Playwright) guardadas para el informe.

## 5. Riesgos del propio plan de pruebas

| Riesgo | Mitigación |
|---|---|
| Tests de integración que dependen del orden o comparten datos | Ejecución en serie y tablas vaciadas antes de cada test; datos creados con factorías |
| Fechas que cambian con el día de ejecución | Fechas relativas o reloj controlado (`vi.useFakeTimers`) en los tests que dependen de "hoy" |
| E2E intermitentes por tiempos de espera | Esperas basadas en el estado de la página (*locators* de Playwright), nunca pausas fijas |
| Tocar la base de datos de desarrollo del autor | Bases separadas (`taskflow_test`, `taskflow_e2e`) y una comprobación que aborta si la URL no apunta a ellas |
| El sandbox del asistente no puede instalar dependencias ni usar Docker | El autor ejecuta `pnpm install` y levanta PostgreSQL; el asistente sí puede ejecutar los tests contra la base ya levantada |
