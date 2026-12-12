# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Decidido en ADR 0011: React + Vite + TypeScript, bun, Tailwind CSS y shadcn/ui. Tipos y validación desde `contracts/*.schema.json`.

## Users

Personas no técnicas cuyo equipo (laptop o servidor) va lento y no saben por qué. Quieren ver qué ocupa el disco o la memoria, qué se puede liberar y con qué riesgo, sin entender procesos ni rutas.

Inferido de `docs/arquitectura/idea-final.md` y del encargo del usuario ("cualquier usuario no técnico"). Pendiente de confirmar con el usuario.

## Product Purpose

Companion local: mide CPU, RAM, disco y procesos; recomienda qué liberar con riesgo y beneficio en lenguaje simple; la persona aprueba una lista exacta; el producto mueve a cuarentena, nunca borra, y permite restaurar.

Éxito: la persona entiende el estado de su equipo en menos de un minuto y libera espacio sin miedo a perder nada.

## Positioning

Un limpiador que muestra la lista exacta antes de tocar nada y que deja todo en cuarentena reversible. No borra por su cuenta.

## Constraints

- Solo español (ADR 0011, decisión 12).
- Solo llama a la API del núcleo en `127.0.0.1`; no ejecuta comandos ni lee archivos.
- Ninguna acción sin pasar por `/plan` y confirmación explícita.
- Contraste de texto secundario cumple WCAG AA en modo claro y oscuro (especificación frontend, sección 8).
- Estilo minimalista; referencias en `ui/docs/referencias/`.
