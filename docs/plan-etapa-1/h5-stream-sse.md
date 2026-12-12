# Plan H5: stream SSE en vivo (`GET /api/v1/stream`)

Base: `docs/adr/0009-plan-etapa-1.md` (fila H5), `docs/adr/0007-arquitectura-tipo-t3.md` (decisión 5: SSE servidor a cliente, snapshot cada 1 a 2 s), `docs/adr/0010-arquitectura-nucleo.md` (decisión 2: capas), `docs/adr/0011-arquitectura-frontend.md` (decisiones 3 y 4: hook SSE, stream solo con pestaña visible), `docs/arquitectura/contrato-report-v1.md` (endpoints), `docs/arquitectura/especificacion-backend.md` (sección 5), `docs/arquitectura/especificacion-frontend.md` (sección 3), `docs/plan-etapa-1/h3-recomendaciones-cuarentena.md` (P5 y P12).

## 1. Objetivo y cierre

Hoy el contrato lista `GET /api/v1/stream` ("SSE con snapshots cada 1 a 2 s"), pero `core/src/companion/api/app.py` no lo tiene. H5 lo añade para que la UI reciba CPU, RAM, disco y procesos en vivo:

- `GET /api/v1/stream` responde `text/event-stream` y emite un `report@1` completo cada 2 s, el primero en cuanto se abre.
- Cada evento sale de un caso de uso nuevo, `analizar_en_vivo`, que solo lee sensores. No escanea disco ni toca las recomendaciones que usa `plan`.
- Sin dependencias nuevas: se usa el soporte SSE nativo de FastAPI (`fastapi.sse.EventSourceResponse` y `ServerSentEvent`, presente en la versión fijada `fastapi 0.168.0`).
- El núcleo se apaga con Ctrl+C aunque haya un stream abierto.

Cierre verificable en `core/`:

```bash
uv run ruff check src tests && uv run ruff format --check src tests && uv run pytest tests -q
```

Más prueba real en Linux (T4): `curl -N` al servidor local recibe al menos dos eventos `snapshot` que validan como `ReportV1`, y el proceso termina en menos de 4 s tras `SIGINT` con el stream abierto.

## 2. Decisiones

Se toma la opción más conservadora en cada punto: la que no cambia el esquema, no añade dependencias y no toca el flujo `snapshot` → `plan` → `apply` de H3.

| D | Tema | Decisión | Por qué |
|---|---|---|---|
| D1 | Intervalo de muestreo | 2 s fijos. `crear_app` recibe `intervalo_stream: float = 2.0` solo para que las pruebas usen `0.01` | Está dentro del "1 a 2 s" de 0007 y del contrato. Es el extremo que menos carga añade a la CPU que se mide (0011, decisión 4). `cpu_percent(interval=None)` mide desde la llamada anterior: 2 s dan una muestra estable |
| D2 | Formato del evento | `event: snapshot` y `data:` con el `report@1` en JSON de una sola línea (`model_dump_json(by_alias=True)`, así sale `schema` y no `schema_`). Sin `id:` ni `retry:` | El nombre `snapshot` deja sitio a otros tipos de evento sin romper la UI. Sin `id`, porque el núcleo no reenvía eventos perdidos y un `Last-Event-ID` haría creer lo contrario. Sin `retry`: la UI pide `GET /snapshot` al reabrir (especificación frontend, sección 3) |
| D3 | Qué se emite si nada cambia | Se emite igual, un evento cada 2 s, sin deduplicar | Cada informe trae un `report_id` y un `generado_en` nuevos, y la CPU cambia siempre: no existe "sin cambios". Comparar informes sería código sin beneficio. FastAPI añade además un comentario `: ping` si el generador pasa 15 s sin emitir; `EventSource` lo ignora |
| D4 | Cierre del stream | El servidor no cierra el stream por su cuenta. Lo cierra el cliente (`EventSource.close()` al ocultar la pestaña) y Starlette cancela el generador en su siguiente `await`. Al apagar el núcleo, `uvicorn.run(..., timeout_graceful_shutdown=2)` | Probado con `uvicorn` de `core/`: sin ese parámetro, Ctrl+C se queda colgado mientras haya un stream abierto (había que matar el proceso a los 8 s). Con `timeout_graceful_shutdown=2` sale en 2,2 s. Si falla el análisis, el stream se corta y `EventSource` reconecta solo |
| D5 | `report@1` completo o delta | Completo | El contrato dice "SSE con snapshots". La UI valida cada evento con el mismo zod y guarda "el último `report@1` válido" (especificación frontend, sección 3). Un delta exigiría un esquema nuevo (`report@2` o un tipo aparte) y lógica de fusión en la UI. El costo son unos pocos KB cada 2 s por loopback |
| D6 | Contenido del evento | Solo sensores. `recomendaciones: null` y `cuarentena: null`, con `no_disponible["recomendaciones"]` y `no_disponible["cuarentena"]` = `"solo_en_snapshot"` | El escaneo puede tardar hasta 5 s (P12), más que el intervalo. Además, `AnalizarSistema` con `ultimo_snapshot` reescribe el diccionario que usa `plan` (P5): si el stream lo tocara, un `plan` podría rechazar ids que la persona acaba de ver. El dashboard en vivo solo necesita CPU, RAM, disco y procesos; las recomendaciones llegan con el botón Analizar (`GET /snapshot`) |
| D7 | Implementación | Generador `async` con `response_class=EventSourceResponse`. La lectura de psutil va en `asyncio.to_thread` (es bloqueante) y la espera en `asyncio.sleep`. La validación del SO pasa a una dependencia `_so_actual()` común con `/snapshot`, para que un SO no soportado dé 501 con `ErrorBody` antes de abrir el stream | FastAPI ya añade `Cache-Control: no-cache`, `X-Accel-Buffering: no` y el ping (comprobado en `fastapi/routing.py` de la versión fijada). Probado: con `Depends`, el 501 sale como JSON normal. Un `raise` dentro del generador saldría con el stream ya abierto |
| D8 | Varios clientes | Un bucle por conexión. `PsutilSensor` ya serializa con `threading.Lock` | ponytail: con N pestañas visibles se hacen N lecturas cada 2 s y la CPU% sale del intervalo entre llamadas de cualquiera. Si molesta, se pasa a un único productor que reparte el mismo informe a todos |

## 3. Cambio de contrato (PR aparte, como P11 en H3)

Solo documentación, en `docs/arquitectura/contrato-report-v1.md`. **No** cambian `core/src/companion/contract/report_v1.py`, `api_v1.py` ni `contracts/*.schema.json`: `no_disponible` ya es `dict[str, str]` con razones libres. Lo hace T0 en la rama `docs/contrato-stream-sse`, que necesita el visto bueno de la persona B (UI) porque fija lo que consume su hook (0009: el contrato se cambia solo por PR acordado). Se mergea antes del PR de implementación.

Cambios exactos:

1. En la tabla de endpoints, la fila de `/api/v1/stream` pasa de "SSE con snapshots cada 1 a 2 s" a "SSE con un `report@1` completo cada 2 s (ver sección `GET /api/v1/stream`)".
2. Nueva subsección `### GET /api/v1/stream` al final de "Cuerpos":
   - `Content-Type: text/event-stream`. Un evento cada 2 s; el primero, al abrir.
   - Forma de cada evento: línea `event: snapshot`, línea `data: <report@1 en JSON de una línea>` y una línea en blanco. Sin `id` ni `retry`.
   - Los comentarios `: ping` se ignoran.
   - En el stream, `recomendaciones` y `cuarentena` van en `null`, con `no_disponible["recomendaciones"] = "solo_en_snapshot"` y `no_disponible["cuarentena"] = "solo_en_snapshot"`. Para verlas: `GET /api/v1/snapshot` y `GET /api/v1/quarantine`.
   - La UI conserva las recomendaciones y la cuarentena de la última respuesta de esos endpoints, y toma del stream solo `cpu`, `ram`, `disco` y `procesos`.
   - El servidor no cierra el stream: lo cierra el cliente. Al reabrir, la UI pide primero `GET /api/v1/snapshot`.
   - Un SO no soportado responde 501 `no_implementado` con `ErrorBody`, antes de abrir el stream.

## 4. Tareas

Cada tarea la revisa un validador **Opus con esfuerzo medio**, distinto del ejecutor, antes de pasar a la siguiente ola.

| id | Archivo(s) | Qué hace | Aceptación (comando) | Depende de | Rol | Ejecutor |
|---|---|---|---|---|---|---|
| T0 | `docs/arquitectura/contrato-report-v1.md` | PR de contrato aparte (rama `docs/contrato-stream-sse`) con los cambios exactos de la sección 3 de este plan. Solo ese archivo | `rg -n "cada 1 a 2 s" docs/arquitectura/contrato-report-v1.md` no encuentra nada; `rg -n "event: snapshot\|solo_en_snapshot" docs/arquitectura/contrato-report-v1.md` encuentra ambas; `git diff --name-only origin/main` lista solo ese archivo; `python3 docs/adr/adr.py --check` pasa | — | Ejecutor docs | opencode-free (`opencode/deepseek-v4.1-flash-free`) |
| T1 | `core/src/companion/application/analizar_sistema.py`, `core/tests/application/test_en_vivo.py` | Función `analizar_en_vivo(sensor: SensorPort, machine_id: UUID, so: So) -> ReportV1`: llama a `AnalizarSistema(sensor).ejecutar(machine_id, so)` sin `ultimo_snapshot` ni puertos de limpieza, y añade `no_disponible["recomendaciones"]` y `no_disponible["cuarentena"]` = `"solo_en_snapshot"` (D6). No cambia `AnalizarSistema`. Prueba con un `SensorFalso` local, como en `tests/api/test_snapshot.py` | `uv run pytest tests/application/test_en_vivo.py tests/domain/test_analizar_sistema.py -q` en verde. La prueba comprueba: `recomendaciones is None`, `cuarentena is None`, las dos razones `solo_en_snapshot`, `cpu.porcentaje` igual al del sensor falso, y que `ReportV1.model_validate(r.model_dump(by_alias=True))` valida. `test_analizar_sistema.py` pasa sin cambios | — | Ejecutor medio | codex (`gpt-6-luna`, esfuerzo medio) |
| T2 | `core/src/companion/api/app.py`, `core/tests/api/test_stream.py` | Dependencia `_so_actual()` que devuelve el `So` o lanza `ApiError(NO_IMPLEMENTADO, ..., 501)`; `/snapshot` pasa a usarla. Parámetro `intervalo_stream: float = 2.0` al final de `crear_app`. Ruta `GET /api/v1/stream` con `response_class=EventSourceResponse`: generador `async` que en bucle hace `await asyncio.to_thread(analizar_en_vivo, sensor, machine_id, so)`, emite `ServerSentEvent(raw_data=r.model_dump_json(by_alias=True), event="snapshot")` y espera con `await asyncio.sleep(intervalo_stream)`. No recibe `ultimas_recomendaciones` | `uv run pytest tests/api -q` en verde. `test_stream.py` usa `TestClient(crear_app(SensorFalso(), MAQUINA, intervalo_stream=0.01))` y `client.stream("GET", "/api/v1/stream")`, lee dos eventos y cierra. Comprueba: 200; `content-type` empieza por `text/event-stream`; `cache-control: no-cache`; cada evento trae `event: snapshot`; `data` trae `"schema": "report@1"` y no `schema_`, y valida como `ReportV1`; los dos `report_id` son distintos; `recomendaciones` es `null` con la razón `solo_en_snapshot`. Con `monkeypatch` de `companion.api.app.platform.system` a `"Plan9"`: `GET /api/v1/stream` da 501 JSON que valida como `ErrorBody` con `no_implementado`. `test_snapshot.py` y `test_cuarentena_api.py` pasan sin cambios | T1 | Ejecutor medio | sonnet |
| T3 | `core/src/companion/api/__main__.py` | Añadir `timeout_graceful_shutdown=2` a `uvicorn.run(...)` (D4). Nada más | `rg -n "timeout_graceful_shutdown=2" src/companion/api/__main__.py` encuentra la línea; `uv run python -c "import companion.api.__main__"` no falla. La prueba de apagado real está en T4 | — | Ejecutor ligero | haiku |
| T4 | Revisión y cierre de H5 | Ruff y pytest en `core/`. Contrato campo a campo frente a T0. Comprobar con `rg` que `analizar_en_vivo` no recibe `ultimas_recomendaciones` ni el escáner y que no cambia nada en `core/src/companion/contract/` ni en `contracts/`. Prueba real en Linux con `HOME` temporal | Ruff y pytest en verde. `git diff --stat origin/main -- contracts core/src/companion/contract` vacío. Con `HOME=$(mktemp -d) uv run python -m companion.api &`, este comando imprime un número ≥ 2 y no falla: `curl -sN --max-time 5 http://127.0.0.1:8765/api/v1/stream \| uv run python -c "import sys,json; from companion.contract.report_v1 import ReportV1; d=[l[6:] for l in sys.stdin.read().splitlines() if l.startswith('data: ')]; [ReportV1.model_validate_json(x) for x in d]; assert json.loads(d[-1])['cpu']['porcentaje'] is not None; print(len(d))"`. Con un `curl -sN` abierto contra el stream, `kill -INT` del servidor lo termina en menos de 4 s. `GET /snapshot` seguido de 5 s de stream y de `POST /plan` con un id del snapshot (si hay alguno) da 200: el stream no pisó las recomendaciones. Sin `apply` | T0, T2, T3 | Validador | Opus, esfuerzo medio |

Olas:

1. T0, T1 y T3 en paralelo. Ninguna depende de otra.
2. T2 (necesita `analizar_en_vivo` de T1).
3. T4. El PR de T0 se mergea antes que el de implementación (T1 a T3).

| Ejecutor | Tareas |
|---|---|
| opencode-free | T0 |
| codex | T1 |
| sonnet | T2 |
| haiku | T3 |
| Opus medio (validador) | revisión de cada tarea y T4 |

## 5. Bloqueos y decisiones por defecto

Sin bloqueos abiertos. Se tomaron por defecto:

| Pregunta | Tomada | Por qué |
|---|---|---|
| ¿Entra el hook `useStream.ts` de la UI en H5? | No: H5 entrega el endpoint y el contrato; el hook es de la persona B | `ui/` no está en `main`. El criterio de 0009 ("La UI consume la API en vivo por SSE") se cierra cuando B conecte `useStream.ts` contra este contrato (especificación frontend, sección 3). Hasta entonces, la prueba de T4 con `curl` es la verificación |
| ¿1 s o 2 s? | 2 s | D1 |
| ¿Recomendaciones en el stream? | No, `null` con `solo_en_snapshot` | D6 |
| ¿Cookie de sesión en el stream? | Fuera de H5 | El endpoint de canje de token sigue pendiente en el contrato (especificación frontend, sección 4). El stream queda igual de protegido que `/snapshot` hoy: solo `127.0.0.1` |
| ¿Dependencia `sse-starlette`? | No | FastAPI 0.168 trae SSE nativo con cabeceras y ping |

## 6. Fuera de H5

- Hook `useStream.ts` y zona Dashboard en la UI (persona B, contra el contrato de T0).
- Cookie de sesión, endpoint de canje y validación de `Host` (pendientes en el contrato).
- `POST /api/v1/explain`.
- Reenvío de eventos con `Last-Event-ID`, deltas y productor único para varios clientes (D8).
- SSE a través de `ssh -L` (remoto, fuera de etapa 1; 0007 lo deja como no verificado).

## 7. Riesgo principal

Que el stream degrade el resto del núcleo: que bloquee el event loop con psutil, que pise las recomendaciones que usa `plan` o que impida apagar el proceso. Mitigación:

- T2 lleva la lectura a `asyncio.to_thread`.
- T1 construye el informe sin `ultimo_snapshot`, y T4 lo comprueba con `rg` y con `snapshot` → stream → `plan` en real.
- T3 fija `timeout_graceful_shutdown`, y T4 mide el apagado con el stream abierto.
