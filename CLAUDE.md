@AGENTS.md

# TaskFlow — instrucciones para el asistente

- Proyecto académico: todo el código lo genera el asistente. El autor no programa a mano.
- Antes de cambiar código, respeta `docs/especificacion.md` (requisitos RF/RNF) y `docs/arquitectura.md` (capas y convenciones).
- Registra cada interacción relevante (prompt literal del autor, resultado, decisión y observaciones) en la bitácora local de la actividad en curso: `docs/bitacora-actividad-2.md` (la de la Actividad 1 es `docs/bitacora-prompts.md`). Están en `.gitignore`: no son entregables (los extractos van en el informe).
- Next.js 16: consulta `node_modules/next/dist/docs/` antes de usar una API de la que no estés seguro.
- Gestor de paquetes: **pnpm** (versión fijada en `packageManager`). No uses npm ni generes `package-lock.json`.
- Actividad 2 (rama `feat/actividad-2-tests`): el objetivo es el entorno de pruebas y los tests, generados por el asistente. No modifiques el código de la aplicación salvo que el autor lo pida (p. ej. para corregir un bug que revele un test). En `main` (Actividad 1) no se añaden tests.
- Verifica con `pnpm check` (lint + formato + typecheck) y `pnpm build` antes de dar un hito por terminado.
- `pnpm install` no funciona en el sandbox del asistente: si añades dependencias, decláralas en `package.json` y pide al autor que ejecute `pnpm install`.
- Al terminar un hito, entrega al autor los pasos para probarlo con `pnpm dev`, con lo que debe ver en cada paso. No le pidas build ni start: los verifica el asistente. No propongas commit: el autor prueba, aprueba y entonces pide el commit. Docker se prueba al final.
- Los commits solo se hacen cuando el autor los pide. Nunca hagas push.
- Los commits los firma solo el autor: sin trailer `Co-Authored-By` ni atribución a la IA en el mensaje (la autoría de la IA se documenta en la bitácora).
