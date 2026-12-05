# Arquitectura y convenciones

Estructura aprobada por el autor (ver la entrada #9 de la bitácora). Complementa la [especificación](especificacion.md).

## Estructura de carpetas

```
src/
├─ app/                        # [Next.js] Solo routing. Carpeta = URL. Sin lógica de negocio.
│  ├─ (public)/                # Grupo de páginas sin sesión: /login, /register
│  ├─ (private)/               # Grupo de páginas con sesión. layout.tsx = barra superior + menú lateral
│  │                           #   /dashboard, /tasks, /board, /projects, /tags
│  ├─ api/                     # Endpoints REST. Cada route.ts valida, delega al módulo y responde
│  ├─ layout.tsx               # Layout raíz: <html>, tema MUI y providers
│  └─ page.tsx                 # "/"
├─ modules/<dominio>/          # [Proyecto] Un módulo por dominio: tasks, projects, tags, board, stats, auth
│  ├─ domain/                  #   Puro: tipos, esquemas Zod y reglas. Sin BD ni React
│  ├─ server/                  #   Solo servidor: *.service.ts (casos de uso) y *.repository.ts (Prisma)
│  └─ ui/                      #   Cliente: components/ y hooks/ (TanStack Query)
├─ shared/                     # [Proyecto] Código transversal
│  ├─ server/                  #   db.ts, db-errors.ts, env.ts, session-policy.ts, http/ (errores y respuestas)
│  ├─ ui/                      #   Componentes genéricos: AppShell, Sidebar, ConfirmDialog…
│  ├─ lib/                     #   Isomórfico: cliente fetch tipado, fechas, constantes
│  └─ theme/                   #   Tema de MUI
└─ proxy.ts                    # [Next.js] Antes "middleware". Redirige a /login sin sesión
prisma/                        # schema.prisma, migrations/, seed.ts
```

Lo marcado como **[Next.js]** es una convención del framework. Lo marcado como **[Proyecto]** es una decisión nuestra.

## Capas y dependencias

```
app/api/**/route.ts ──▶ modules/*/server/*.service.ts ──▶ modules/*/server/*.repository.ts ──▶ Prisma
        │                          │
        └────────────┬─────────────┘
                     ▼
            modules/*/domain  (esquemas, tipos, reglas puras)
                     ▲
modules/*/ui ────────┘  (y la API REST vía shared/lib)
```

| Capa | Responsabilidad | Prohibido |
|---|---|---|
| `route.ts` | Obtener la sesión, validar la entrada con Zod, llamar al servicio y mapear la respuesta | Acceder a Prisma o contener reglas de negocio |
| `*.service.ts` | Casos de uso, autorización (propiedad del recurso) y reglas de negocio. Lanza errores tipados | Conocer HTTP (`Request`, `NextResponse`) |
| `*.repository.ts` | Consultas Prisma, siempre filtradas por `userId` | Contener reglas de negocio |
| `domain/` | Tipos, esquemas y funciones puras | Importar de `server/` o `ui/`, el cliente de Prisma o React. Sí puede importar `@/generated/prisma/enums`, que solo contiene constantes (`TaskStatus`) |
| `ui/` | Componentes y hooks de cliente. Habla con la API por HTTP | Importar de `server/` |

- Todo archivo de `server/` empieza con `import "server-only"`. Excepciones: `modules/auth/server/auth.config.ts` y `shared/server/session-policy.ts`, porque también los carga `proxy.ts`. No tocan la BD.
- La autenticación vive en `modules/auth/server/`: `auth.ts` (Auth.js), `auth.config.ts` (configuración ligera compartida con el proxy) y `session.ts` (`requireUserId()`). Los endpoints de otros módulos importan `requireUserId` de ahí; `shared/` nunca importa de `modules/`.
- `withErrorHandling` llama a `unstable_rethrow` antes de traducir errores: las señales internas de Next.js (rutas dinámicas durante el build, `redirect`, `notFound`) no deben convertirse en respuestas de la API.
- Ejemplos ejecutables de la API en `docs/api.http`.
- Componentes de `app/` que leen la sesión y no son reutilizables van en carpetas privadas (`app/(private)/_components/`).
- ESLint (`no-restricted-imports` en `eslint.config.mjs`) impide que `domain/`, `ui/`, `shared/ui` y `shared/lib` importen de `server/`.
- Un recurso de otro usuario se trata como inexistente: el servicio lanza `NotFoundError` y la API responde `404` (RF-05).

## Convenciones

- **Nombres de archivo.** `kebab-case` con sufijo de rol: `task.service.ts`, `task.repository.ts`, `task.schemas.ts`, `task.rules.ts`, `task.types.ts`. Los componentes React van en `PascalCase.tsx`.
- **Sin valores mágicos.** Se usan los enums de Prisma (`TaskStatus`, `TaskPriority`) y constantes con nombre.
- **Imports.** Siempre con el alias `@/` cuando cruzan de módulo.
- **Carpetas vacías.** Las que aún no tienen código llevan un `.gitkeep`, que se elimina al crear el primer archivo.
