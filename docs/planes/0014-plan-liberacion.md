# Plan de implementación: liberación de CPU y RAM (ADR 0014)

Fuente: [ADR 0014](../adr/0014-liberacion-cpu-ram-con-analisis-ia.md) y el documento de implementación privado (https://claude.ai/artifact/3uBe5oSnQWu8ixVj2vc3GK).

Rama base: `t3/penguin-ops-integracion`. El análisis con asistente existe en core (`analizar_con_agente.py`, `analisis_jobs.py`, `harnesses.py`); el commit `5159f2f` (UI de análisis) no está en esta rama.

## Unidades de trabajo

| # | Unidad | Capa | Depende de | Criterio de salida |
|---|---|---|---|---|
| U1 | Contrato `liberacion@1` (modelo pydantic de análisis por proceso) y validación de salida: pid dentro del top 5, `create_time` coincide, sin dependientes inventados | core `contract/` + `application/` | — | Tests: pid fuera del top 5 se descarta; `create_time` distinto se descarta |
| U2 | Dependientes por árbol de procesos (`children(recursive=True)`, `parent()`) como puerto y adaptador psutil | core `application/ports.py` + `adapters/` | — | Test: proceso con hijos y padre devuelve la lista correcta; permisos denegados → "no verificable" |
| U3 | Cierre de proceso: solo usuario actual; excluye root, PID 1 y el propio núcleo; revalida PID y `create_time`; `SIGTERM` con espera corta | core `application/` + `adapters/` | U2 | Tests: root rechazado, PID 1 rechazado, proceso cambiado rechazado, `SIGTERM` aplicado |
| U4 | Registro de auditoría en JSON Lines (fecha, recurso, pid, nombre, acción, prioridad anterior/nueva, dependientes, riesgo, resultado) | core `adapters/` | U3 | Una línea por acción; `GET /api/v1/liberacion/auditoria` devuelve las últimas |
| U5 | Endpoints: `POST /api/v1/liberacion/analisis` (job), `POST /api/v1/liberacion/cerrar` (exige casilla y análisis vigente), `GET /api/v1/liberacion/auditoria`. `POST /api/v1/renice` ya existe | core `api/` | U1, U3, U4 | Tests de API: 202 en análisis; cerrar sin análisis vigente → 409; sin confirmación → 400 |
| U6 | UI: botón Liberar deshabilitado sin análisis vigente; tarjetas por proceso con explicación, riesgo y dependientes; doble confirmación para cerrar; en CPU, renice por defecto | ui `src/` | U5 | Tests de componentes; flujo verificado en la vista |
| U7 | Documentación: README de instalación y ADR 0014 a "aceptada" tras la prueba en Linux | docs | U5, U6 | `adr.py --check` pasa |

## Orden de ejecución

1. U1 y U2 (archivos distintos, sin conflicto).
2. U3 tras U2.
3. U4 tras U3.
4. U5 tras U1, U3 y U4.
5. U6 tras U5.
6. U7 al final.

## Restricciones

- Linux y macOS. Windows fuera.
- Nunca cerrar procesos fuera del usuario actual.
- Cerrar nunca se intenta sin análisis vigente y doble confirmación.
- Sin cambios en el flujo de disco ni en cuarentena.
- Cada unidad con pruebas antes de pasar a la siguiente.
