---
adr: 0014
titulo: "Decisión: liberación de CPU y RAM con análisis de IA y acciones acotadas"
fecha: 2026-12-12
estado: propuesta
relacionados: [0004, 0013]
---

# Decisión: liberación de CPU y RAM con análisis de IA y acciones acotadas

Base: sesión de grilling del 2026-12-12 sobre liberación de CPU y RAM; documento de implementación en https://claude.ai/artifact/3uBe5oSnQWu8ixVj2vc3GK (privado, para revisión). Código existente: `core/src/companion/adapters/prioridad_psutil.py` (renice), `core/src/companion/contract/report_v1.py` (enum `Accion`).

## Contexto

PenguinOps ya libera espacio en disco con cuarentena reversible (ADR 0004, ADR 0013). En CPU y RAM no existe cuarentena. La acción real hoy es `renice`, que solo baja prioridad. El enum `Accion` tiene `cerrar_proceso`, pero no hay código que lo ejecute. Cerrar procesos sin entender su papel puede romper trabajo del usuario, así que la persona debe decidir con una explicación clara.

## Decisión

- **CPU:** "Liberar" baja prioridad por defecto (`renice`). Cerrar es una segunda opción.
- **RAM:** "Liberar" solo ofrece cerrar, porque bajar prioridad no libera memoria.
- **Análisis obligatorio:** "Liberar" queda deshabilitado hasta que exista un análisis vigente del proceso. El análisis cubre el top 5 por recurso y explica qué es el proceso, qué pasa si se baja o se cierra, su riesgo y sus dependientes.
- **Dependientes:** árbol de procesos con psutil (padre e hijos). La IA no puede inventarlos.
- **Cerrar:** solo procesos del usuario actual; nunca root, PID 1 ni el núcleo. Requiere doble confirmación con resumen de dependientes y casilla explícita. Antes de ejecutar se revalida PID y `create_time`.
- **Irreversible y auditado:** cerrar no se deshace y no intenta relanzar el proceso. Cada acción queda en un registro de auditoría.
- **Plataformas:** Linux y macOS. Windows queda fuera.

## Alternativas

| Opción | Pro | Contra |
|---|---|---|
| Solo `renice` en CPU y RAM | Sin riesgo de cierre | No libera memoria; en RAM no ofrece nada útil |
| Cerrar por reglas sin IA | Libera de verdad | Cierra procesos importantes sin explicación |
| **Análisis IA + renice en CPU + cerrar en RAM con doble confirmación (elegida)** | Explica antes de actuar; la persona decide | Depende del asistente y del análisis de la sección de IA; más código y pruebas |

## Consecuencias

- Se añade el contrato `liberacion@1` y los endpoints `POST /api/v1/liberacion/analisis`, `POST /api/v1/liberacion/cerrar` y `GET /api/v1/liberacion/auditoria`. `POST /api/v1/renice` ya existe.
- La validación de la salida de la IA rechaza cualquier `pid` fuera del top 5 o con `create_time` distinto.
- Cerrar un proceso requiere pruebas de exclusión (root, PID 1, núcleo) y de cambio de proceso entre análisis y acción.
- Queda abierto: si el cierre usa `SIGTERM` y, después, `SIGKILL` con segunda confirmación; permisos de macOS para leer dependientes; reutilización del análisis durante un minuto; comportamiento cuando el asistente no está disponible.
- Depende de ADR 0004 y del flujo de análisis con asistente (commit `5159f2f`), que todavía no está en `main`.

## Relacionados

Extiende [ADR 0004](0004-agente-recursos.md) al recurso de CPU y RAM. Sigue el criterio de [ADR 0013](0013-borrado-definitivo-desde-cuarentena-solo-por-accion-explicita.md): ninguna acción destructiva sin decisión explícita de la persona.
