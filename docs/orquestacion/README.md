# Orquestación de planes

Estado: 2026-12-11. Concepto de trabajo para ejecutar planes. Fuente visual: diapositivas 06, 07, 09 y 11 de la charla de Pasho (Deskathon).

Este documento fija cómo debe comportarse la ejecución de un plan antes de generarlo. Las imágenes están en `imagenes/`.

El prompt de orquestación del autor, sus roles y las diferencias con la tabla de este proyecto están en `prompt-de-referencia.md`.

## 1. Cuatro roles

![Cuatro roles: orquestador, planificador, ejecutores en paralelo y validador](imagenes/slide-06-cuatro-roles.png)

*Fuente: `imagenes/slide-06-cuatro-roles.png`.*

| Rol | Hace | No hace |
|---|---|---|
| Orquestador | Decide y reparte. Es la conversación con la persona | Implementar |
| Planificador | Investiga y arma el plan: pasos, archivos, dependencias | Escribir código del producto |
| Ejecutor | Solo implementa una tarea acotada | Decidir alcance ni aprobar su propio trabajo |
| Validador | Revisa que el resultado esté bien | Implementar la corrección él mismo |

Regla: ningún ejecutor valida su propio trabajo.

## 2. Paralelo cuando las tareas son independientes

![En fila frente a en paralelo: tres tareas con tres agentes hijos terminan antes](imagenes/slide-07-en-paralelo.png)

*Fuente: `imagenes/slide-07-en-paralelo.png`.*

- Un plan se divide en tareas. Las que no dependen entre sí van en paralelo.
- Las que dependen de otra van después, en fila.
- En el plan se marca cada tarea con su dependencia (`depende_de`). Sin esa marca no se paraleliza.

## 3. Loop hasta el resultado

![Loop: intenta, revisa, ¿ya quedó? Si no, otra vez](imagenes/slide-09-loop.png)

*Fuente: `imagenes/slide-09-loop.png`.*

- Un ciclo repite intentar, revisar y verificar hasta cumplir el criterio de aceptación del plan.
- El criterio se escribe antes de empezar, no al final. Sin criterio, el loop no sabe cuándo parar.
- Cada harness lo implementa a su manera (`/loop`, `/goal`). En este entorno usamos los skills de ECC (ver sección 5).

## 4. Orquestación + loop: el comportamiento objetivo

![Orquestación con planificadores por tema, ejecutores y validador; si queda algo, regresa al orquestador](imagenes/slide-11-orquestacion-loop.png)

*Fuente: `imagenes/slide-11-orquestacion-loop.png`.*

Flujo al ejecutar un plan:

1. **Orquestador** recibe el plan aprobado por la persona.
2. Lo divide en **planificadores** por tema (por ejemplo: núcleo, UI, empaquetado). Cada uno arma sus tareas y dependencias.
3. Las tareas independientes salen a **ejecutores en paralelo**. Cada ejecutor trabaja solo su tarea y devuelve evidencia (diff, prueba que pasa).
4. El **validador** revisa el conjunto contra el criterio de aceptación.
5. Si queda algo pendiente, **regresa al orquestador**, que reabre solo esas tareas. Si todo pasa, entrega el resultado.

Límite: el loop tiene tope de intentos. Al llegar al tope, se detiene y reporta a la persona en vez de seguir.

## 5. Agentes disponibles en este entorno

Estos son los agentes y skills que existen hoy en el entorno. Se verificaron en la lista de agentes de la sesión del 2026-12-11.

| Rol del diagrama | Agente o skill | Cuándo usarlo |
|---|---|---|
| Orquestador | Claude en la conversación; `ecc:orch-pipeline`, `ecc:team-agent-orchestration`, `ecc:dev-team` | Coordinar el plan y reabrir tareas pendientes |
| Planificador | `ecc:planner`, `ecc:architect`, `ecc:prp-plan`, `ecc:plan-orchestrate` | Armar el plan con dependencias. `plan-orchestrate` lee un plan y genera cadenas de agentes |
| Ejecutor (tarea acotada) | `general-purpose`, `caveman:cavecrew-builder` (1 o 2 archivos), `ecc:prp-implement` | Implementar una tarea del plan |
| Ejecutor (segunda opinión o tarea larga) | `codex:codex-rescue`, `agy:agy-rescue`, `opencode-rescue` | Tareas acotadas que conviene sacar del contexto principal |
| Validador | `ecc:code-reviewer`, `ecc:python-reviewer`, `ecc:fastapi-reviewer`, `ecc:react-reviewer`, `ecc:typescript-reviewer`, `ecc:security-reviewer`, `ecc:tdd-guide` | Revisar según el lenguaje y el riesgo |
| Loop | `ecc:loop-start`, `ecc:loop-status`, `ecc:loop-operator`, `ecc:santa-loop` | Repetir hasta el criterio de aceptación |
| Exploración | `Explore`, `caveman:cavecrew-investigator` | Localizar código sin modificarlo |

Restricciones que aplican:
- Los agentes de otro proveedor (`codex`, `agy`, `opencode`) solo se usan si la persona lo pide o si el orquestador lo decide con justificación.
- Ningún agente sube cambios ni hace merge. Eso lo confirma la persona.

## 6. Modelo por rol

![Validador: tras cada vuelta, lo que falta regresa al orquestador](imagenes/slide-12-validador.png)

*Fuente: `imagenes/slide-12-validador.png`.*

![Modelo sugerido por rol de la charla](imagenes/slide-13-modelo-por-rol.png)

*Fuente: `imagenes/slide-13-modelo-por-rol.png`. Los nombres de la diapositiva (Fable, Opus, Terra, DeepSeek) son ejemplos; esta tabla fija lo que usamos en el proyecto.*

| Rol | Modelo | Herramienta | Por qué |
|---|---|---|---|
| Orquestador | Opus, esfuerzo extra alto (`xhigh`) | Claude Code | Toma las decisiones y reabre tareas; es el rol que más razona |
| Planificador | Opus, esfuerzo medio (`medium`) | Claude Code | Investiga y deja el plan definido; con esfuerzo medio basta |
| Ejecutor (tarea simple) | Haiku | Claude Code (`model: haiku`) | Tareas acotadas y baratas |
| Ejecutor (tarea media) | Sonnet | Claude Code (`model: sonnet`) | Cambios de uno a tres archivos |
| Ejecutor (alternativa gratuita) | `opencode/deepseek-v4.1-flash-free` | `opencode run -m ...` | Modelo gratuito de la familia DeepSeek; respondió en la prueba |
| Ejecutor (respaldo gratuito) | `opencode/mimo-v2.6-flash-free` | `opencode run -m ...` | Otro modelo gratuito de tier flash; respondió en la prueba |
| Validador | Opus, esfuerzo alto (`high`) | Claude Code | Revisa vulnerabilidades y detalles; no se le recorta el razonamiento |

Reglas:
- Un ejecutor gratuito solo recibe tareas acotadas, con criterio de aceptación explícito. Su salida la revisa el validador.
- El validador nunca es el mismo modelo que escribió el código, cuando sea posible.
- Los modelos gratuitos de opencode pueden cambiar o desaparecer. Antes de usarlos en un plan, se vuelve a probar con `opencode models` y una prueba corta.
- Los modelos gratuitos listados por opencode con sufijo `-free` son: `deepseek-v4.1-flash-free`, `mimo-v2.6-flash-free`, `hy4-flash-free`, `iceman-free`, `flint-v1.1-free`, `muse-ember-1.1-free`, `nemotron-3.5-lightning-free`, `nemotron-3.5-super-vl-free`, `seaglass-alpha-free`, `subq-savant-1.4-free` y `tidepool-alpha-free`. Solo se probaron los dos primeros.

## 7. Cómo se traduce a los planes del proyecto

- Cada plan de `docs/` se descompone en tareas con: archivo(s), criterio de aceptación, dependencia y rol asignado.
- Los planes de núcleo y UI de la etapa 1 (ADR 0009, 0010 y 0011) se ejecutan con esta estructura.
- "Sprints" en este documento significan tandas de tareas paralelas separadas por una validación. No son sprints de calendario.

## 8. Modelos equivalentes en otros harness

Cuando el rol no puede correr en Claude Code, se usa el equivalente del mismo nivel en otro harness. La equivalencia es de **nivel de razonamiento**, no de marca.

| Rol | Claude Code | Antigravity (`agy`) | Codex |
|---|---|---|---|
| Orquestador | Opus, `xhigh` | `gemini-4-hydrogen` con `--effort xhigh` | `gpt-6-luna` con `model_reasoning_effort=xhigh` |
| Planificador | Opus, `medium` | `gemini-4-hydrogen` con `--effort medium` | `gpt-6-luna` con `medium` |
| Validador | Opus, `high` | `gemini-4-hydrogen` con `--effort high` | `gpt-6-luna` con `high` |
| Ejecutor ligero | Haiku | `gemini-4-hydrogen` con `--effort low` | `gpt-5.6-luna` con `low` |
| Ejecutor medio | Sonnet | `gemini-4-hydrogen` con `--effort medium` | `gpt-5.6-luna` con `medium` |
| Ejecutor gratuito | `opencode/deepseek-v4.1-flash-free` | — | — |

Comandos probados (2026-12-11), con prompt de prueba `Responde solo: ok`:

```bash
agy -p "<prompt>" --model gemini-4-hydrogen-low --effort low
agy -p "<prompt>" --model gemini-4-hydrogen-xhigh --effort xhigh
codex exec -m gpt-5.6-luna -c model_reasoning_effort=low "<prompt>"
codex exec -m gpt-6-luna -c model_reasoning_effort=xhigh "<prompt>"
```

Notas:
- `agy models` solo lista la familia Gemini 4 Hydrogen para esta cuenta. El archivo `~/.gemini/antigravity-cli/settings.json` tiene configurado `Gemini 3.8 Flash (Medium)`, que no aparece en esa lista. Antes de usarlo en un plan, se confirma qué modelo responde.
- Codex: `gpt-5.6-terra` y `gpt-reserve` están ocultos (`visibility: hide`); no se usan en los planes.
- Los modelos equivalentes se validan igual que los de Claude: el validador revisa la salida del ejecutor, sin importar el harness.
- La equivalencia es una aproximación de nivel. No hay tabla oficial que relacione Opus con Gemini o GPT; cuando un plan dependa de un comportamiento concreto, se prueba antes.

## Pendiente

- Confirmar con el equipo que el orquestador (la conversación) puede lanzar ejecutores en paralelo sobre el mismo repo sin conflictos. Hoy no está verificado: cada ejecutor debe trabajar en su propia rama o carpeta.
- Verificar qué skill de ECC cubre el loop con tope de intentos. Hasta verificarlo, el tope se fija en el plan.
