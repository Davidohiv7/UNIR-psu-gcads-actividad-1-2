@AGENTS.md

# TaskFlow — instrucciones para el asistente

- Proyecto académico: todo el código lo genera el asistente. El autor no programa a mano.
- Antes de cambiar código, respeta `docs/especificacion.md` (requisitos RF/RNF) y `docs/arquitectura.md` (capas y convenciones).
- Registra cada interacción relevante (prompt literal del autor, resultado, decisión y observaciones) en la bitácora local `docs/bitacora-prompts.md`. Está en `.gitignore`: no es un entregable (los extractos van en el informe).
- Next.js 16: consulta `node_modules/next/dist/docs/` antes de usar una API de la que no estés seguro.
- Gestor de paquetes: **pnpm** (versión fijada en `packageManager`). No uses npm ni generes `package-lock.json`.
- Los tests automatizados son el objeto de la Actividad 2: no añadas tests ni frameworks de testing en este proyecto.
- Verifica con `pnpm check` (lint + formato + typecheck) y `pnpm build` antes de dar un hito por terminado.
- `pnpm install` no funciona en el sandbox del asistente: si añades dependencias, decláralas en `package.json` y pide al autor que ejecute `pnpm install`.
- Al terminar un hito, entrega al autor los pasos para probarlo con `pnpm dev`, con lo que debe ver en cada paso. No le pidas build ni start: los verifica el asistente. No propongas commit: el autor prueba, aprueba y entonces pide el commit. Docker se prueba al final.
- Los commits solo se hacen cuando el autor los pide. Nunca hagas push.
- Los commits los firma solo el autor: sin trailer `Co-Authored-By` ni atribución a la IA en el mensaje (la autoría de la IA se documenta en la bitácora).
