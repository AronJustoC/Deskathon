# Registro de decisiones (ADR)

Cada decisión de producto o arquitectura vive aquí como un ADR numerado, con fecha y estado.

## Reglas

- Un ADR nuevo: `python3 docs/adr/adr.py --new "Título"`. Llena `Contexto`, `Decisión` y `Alternativas`.
- Relaciones: el campo `relacionados` del front matter es la fuente de verdad. La columna "Referenciado por" se calcula sola.
- Un ADR no se borra. Si cambia, pasa a `reemplazada` y el nuevo ADR lo referencia.
- Antes de cerrar un cambio: `python3 docs/adr/adr.py --check`, luego `python3 docs/adr/adr.py --index`.
- Fechas en formato `YYYY-MM-DD`. El orden cronológico sale de la fecha y, en el mismo día, del número.

Estados: `propuesta`, `aceptada`, `reemplazada`, `rechazada`.

Las fuentes que sustentan cada ADR están en su propio archivo (sección "Base").

## Índice cronológico

<!-- adr-index:start -->
| ADR | Fecha | Estado | Título | Relacionados | Referenciado por |
|---|---|---|---|---|---|
| [0001](0001-foros-vs-reels.md) | 2026-12-10 | aceptada | Decisión: editor de foros vs creador de reels como panel de Deska | — | 0002, 0003 |
| [0002](0002-escultura-3d.md) | 2026-12-10 | aceptada | Decisión: entorno de escultura 3D como panel de Deska | 0001 | — |
| [0003](0003-arquitectura-web-backend.md) | 2026-12-10 | aceptada | Decisión: Next.js + backend independiente, y cómo se integra con Deska | 0001 | 0004 |
| [0004](0004-agente-recursos.md) | 2026-12-11 | propuesta | Decisión: agente de optimización de recursos | 0003 | 0005, 0014 |
| [0005](0005-companion-local-remoto.md) | 2026-12-11 | propuesta | Companion: local primero, remoto después con el mismo contrato | 0004 | 0006, 0007, 0008 |
| [0006](0006-stack-frontend-escalable.md) | 2026-12-11 | propuesta | Stack: React + Vite en la web local; Next.js fuera del MVP | 0005 | 0007, 0008, 0011 |
| [0007](0007-arquitectura-tipo-t3.md) | 2026-12-11 | propuesta | Arquitectura del companion tipo T3 Code: un núcleo por máquina | 0005, 0006 | 0008, 0009, 0011 |
| [0008](0008-decisiones-grilling-mvp.md) | 2026-12-11 | propuesta | Decisiones del grilling para el MVP del companion | 0005, 0006, 0007 | 0009, 0011, 0013 |
| [0009](0009-plan-etapa-1.md) | 2026-12-11 | propuesta | Plan etapa 1: companion sin integración con Deska | 0007, 0008 | 0010, 0011, 0012 |
| [0010](0010-arquitectura-nucleo.md) | 2026-12-11 | propuesta | Arquitectura hexagonal del núcleo y monorepo | 0009 | 0011 |
| [0011](0011-arquitectura-frontend.md) | 2026-12-11 | propuesta | Arquitectura del frontend de la etapa 1 | 0006, 0007, 0008, 0009, 0010 | 0012, 0013 |
| [0012](0012-estilo-grafico-landing.md) | 2026-12-11 | propuesta | Estilo gráfico de la landing de Companion | 0009, 0011 | — |
| [0013](0013-borrado-definitivo-desde-cuarentena-solo-por-accion-explicita.md) | 2026-12-12 | propuesta | Borrado definitivo desde cuarentena, solo por acción explícita | 0008, 0011 | 0014 |
| [0014](0014-liberacion-cpu-ram-con-analisis-ia.md) | 2026-12-12 | propuesta | Decisión: liberación de CPU y RAM con análisis de IA y acciones acotadas | 0004, 0013 | — |
<!-- adr-index:end -->
