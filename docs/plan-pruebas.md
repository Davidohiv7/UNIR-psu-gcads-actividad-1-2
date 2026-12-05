# Plan de pruebas — Actividad 2

Plan de alto nivel para construir, con un asistente de IA, el entorno de pruebas de TaskFlow (la aplicación de la Actividad 1). Cada fase se relaciona con las tareas del enunciado y con los criterios de la rúbrica.

## 1. Objetivo y alcance

**Objetivo:** validar de forma automatizada las funcionalidades clave de TaskFlow en tres niveles, con un entorno reproducible que cualquiera pueda ejecutar siguiendo el README.

| Nivel | Herramienta | Qué valida | Contra qué |
|---|---|---|---|
| Unitario | Vitest | Lógica pura: reglas de dominio, esquemas, cálculos y utilidades | Funciones aisladas, sin BD ni navegador |
| Integración | Vitest + PostgreSQL `taskflow_test` | Endpoints REST → servicios → repositorios → SQL real | *Route Handlers* llamados en el mismo proceso, con la sesión sustituida en `requireUserId` |
| E2E (interfaz) | Playwright | Flujos de usuario completos, incluida la autenticación real | La app servida en el navegador (Chromium) |

**Fuera de alcance:** pruebas de carga y rendimiento, de seguridad ofensiva (pentesting), visuales por píxel, en múltiples navegadores y de la imagen Docker.

## 2. Fases

### Fase 1 — Análisis y priorización (criterio 1, 20 %)

- Inventario de funcionalidades a partir de los requisitos (RF/RNF) de la Actividad 1.
- Matriz de **riesgo × impacto** para priorizar, con prioridades P1 (crítica), P2 y P3. Como punto de partida, son P1:
  - aislamiento entre usuarios (RF-05);
  - autenticación;
  - reglas de `completedAt` y de "vencida";
  - movimiento y orden del kanban;
  - filtros y ordenación en la BD;
  - estadísticas.
- Qué nivel cubre cada funcionalidad, para evitar repetir la misma prueba en varias capas.
- **Entregable:** `docs/pruebas/estrategia.md`.

### Fase 2 — Diseño de casos de prueba (criterios 1 y 3)

- **Técnicas de diseño:**
  - partición en clases de equivalencia y valores límite (longitudes, fechas, posiciones);
  - tablas de decisión (combinaciones de filtros);
  - transición de estados (`TODO` → `IN_PROGRESS` → `DONE` y `completedAt`);
  - casos negativos y de seguridad (recursos de otro usuario, entradas inválidas, redirecciones abiertas).
- **Catálogo de casos** con identificador, trazado a los requisitos:
  - `TC-U-xx` (unitarios);
  - `TC-I-xx` (integración);
  - `TC-E-xx` (E2E).
- Cada caso tiene: requisito, prioridad, precondiciones, datos de entrada, pasos y resultado esperado.
- **Entregable:** `docs/pruebas/casos.md`, que el autor revisa antes de implementar.

### Fase 3 — Entorno de pruebas (criterio 2, "scripts para instalar dependencias y configurar el *framework*")

- **Dependencias de desarrollo:** `vitest`, `@vitest/coverage-v8` y `@playwright/test`.
- **Configuración:**
  - Vitest con dos proyectos (`unit` e `integration`);
  - Playwright con su propio servidor de la app y su propia base de datos;
  - el *stub* de `server-only`.
- **Base de datos de pruebas:** `taskflow_test` (integración) y `taskflow_e2e` (E2E) en el PostgreSQL del compose. Un *global setup* la crea si no existe y aplica las migraciones, y entre tests se vacían las tablas (salvo el catálogo de prioridades).
- **Datos de prueba:** factorías (`createUser`, `createProject`, `createTask`…) en lugar de depender del seed de demostración.
- **Scripts:** `test:unit`, `test:integration`, `test:e2e`, `test` (las tres capas) y `test:coverage`, más un script de preparación del entorno (`scripts/setup-tests.sh`) que instala los navegadores de Playwright y prepara las bases de datos.
- **Entregable:** el entorno funcionando con un test "humo" por capa.

### Fase 4 — Pruebas unitarias (criterio 3)

- `task.rules` (vencida, `completedAt`)
- `task.schemas` y `task.filters` (esquemas, parseo y serialización de filtros)
- `task.query` (`where`/`orderBy` de Prisma)
- `position` y `board` (punto medio, renumeración, movimiento entre columnas, tarjetas vecinas)
- `stats.calc` (días vacíos, porcentajes)
- `date-only`, `routes` (`safeCallbackUrl`, redirecciones abiertas) y `form-errors`
- `auth.schemas`, `env` (validación de variables) y `http/handler` (traducción de errores)

### Fase 5 — Pruebas de integración (criterio 3)

- **Registro:** 201, 400, 409 (también con el email en mayúsculas) y creación del proyecto "Personal".
- **Proyectos y etiquetas:** CRUD, nombre duplicado (409), contadores y borrado en cascada.
- **Tareas:**
  - crear con prioridad por defecto y etiquetas;
  - PATCH con transiciones de `completedAt`;
  - filtros combinados, búsqueda sin distinguir mayúsculas y orden por prioridad y por fecha (nulos al final).
- **`move`:** vecinas, columna errónea, orden inverso y renumeración de la columna.
- **Estadísticas:** totales, progreso por proyecto y serie de 14 días.
- **Aislamiento (RF-05):** el usuario B recibe 404 en todos los recursos del usuario A, y 401 sin sesión.

### Fase 6 — Pruebas E2E (criterio 3)

Flujos críticos, de 4 a 6 escenarios:

1. Registro → sesión iniciada → dashboard.
2. Redirección a `/login` sin sesión y vuelta a la página pedida tras iniciarla.
3. Crear, editar, completar y borrar una tarea desde la lista, con los filtros conservados en la URL.
4. Arrastrar una tarjeta entre columnas del kanban y comprobar que persiste tras recargar.
5. *Rollback* del kanban cuando la API falla (respuesta interceptada).
6. Cierre de sesión que vuelve a `/login` en el mismo host y puerto (regresión del bug de la Actividad 1).

### Fase 7 — Ejecución, depuración y mejora (criterio 2)

- Ejecutar cada capa y registrar los fallos, distinguiendo los del test de los de la aplicación.
- Iterar con el asistente para corregir y refactorizar. Si un test revela un bug de la aplicación, el autor decide si se corrige.
- **Cobertura de código** con umbrales mínimos (ver la decisión 2).

### Fase 8 — Evidencias (criterio 4)

- Logs de ejecución de cada capa.
- Informe de cobertura en HTML.
- Informe de Playwright en HTML, con capturas y *trazas* de los fallos.
- Capturas de la conversación con la IA en los momentos clave.

### Fase 9 — Documentación y entrega (criterios 4 y 5)

- `README.md` con una sección de pruebas: requisitos, instalación, cómo ejecutar cada capa y dónde ver los informes.
- `package.json` y `pnpm-lock.yaml` como equivalente de `requirements.txt`.
- Informe en Word/PDF sobre la plantilla del autor: alcance, capturas y logs, conversaciones, análisis y conclusiones.

## 3. Forma de trabajo

Es la misma que en la Actividad 1:

- cada fase es un hito;
- el asistente verifica y entrega los pasos de prueba;
- el autor prueba y aprueba;
- después se hace el commit, a nombre del autor;
- las interacciones se registran en `docs/bitacora-actividad-2.md` (local).

## 4. Decisiones (aprobadas por el autor)

1. ✅ **Ubicación de los tests.**
   - Unitarios junto al código (`*.test.ts`), como suele hacerse con Vitest.
   - Integración y E2E en `tests/integration/` y `tests/e2e/`, porque prueban varias capas a la vez.
2. ✅ **Cobertura mínima.** Se propone ≥ 90 % de líneas en `domain/` y ≥ 80 % en `server/`, medida con unitarios e integración juntos. Si no se alcanza, la ejecución falla.
3. ✅ **Base de datos para E2E.** Se propone `taskflow_e2e`, separada de integración y de desarrollo, con la app servida por Playwright (`webServer`) sobre esa base.
4. ✅ **Integración continua.** Se incluye. Un *workflow* de GitHub Actions que ejecute las tres capas en cada *push*, con un servicio PostgreSQL. No lo pide el enunciado, pero refuerza el entorno "completo" y la presentación (criterio 5).
