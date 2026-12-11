# Idea final: companion de recursos

Estado: 2026-12-11. Se entiende sin leer los ADR. "No verificado" = sin comprobar.

## 1. Problema y idea

Una máquina (laptop o servidor) se vuelve lenta y la persona no sabe por qué. El companion:

- **Mide** CPU, RAM, disco y procesos. VRAM fuera del MVP (ADR 0008).
- **Recomienda** qué liberar, con riesgo y beneficio, y explica el porqué en lenguaje natural.
- **Ejecuta la persona**, con un clic y tras ver la lista exacta. El agente nunca borra: mueve a cuarentena (`~/.deska-cuarentena/<fecha>/`) con registro JSON y restauración.

Medido en la máquina de desarrollo: `~/.cache` 14 GB, `~/Downloads` 1.6 GB, sin zombies. El valor está en cachés y archivos grandes; el agente no inventa hallazgos.

Protegido: PID 1, servicios del sistema, `~/.ssh`, `~/.claude`, `~/.codex`, repos git y bases de datos.

## 2. Arquitectura final

- **Un núcleo por máquina** (Python, FastAPI). El mismo código corre local y remoto.
- **Bind en `127.0.0.1`.** `0.0.0.0` solo con `--lan` explícito.
- **Acceso remoto por túnel SSH** (`ssh -L`) al núcleo del servidor. Sin puertos públicos.
- **Emparejamiento de un solo uso** que da una sesión revocable (30 días sin uso, según doc de T3; no verificado en código), en cookie `HttpOnly` con `SameSite=Strict`. Sin token fijo. Se valida la cabecera `Host`.
- **SSE + POST, sin WebSocket.** Razón: snapshot cada 1 a 2 s y pocas acciones; `EventSource` reconecta solo y autentica por cookie. T3 usa WebSocket por su RPC intenso. Se reabre si entra terminal en vivo.
- **Rutas:** `GET /api/v1/snapshot`, `GET /api/v1/stream` (SSE), `POST /api/v1/plan`, `POST /api/v1/apply`, `POST /api/v1/explain`. Contrato de datos `report@1` (Pydantic, `machine_id`, `report_id`).
- **Frontend React + Vite**, build estático `dist/` servido por el mismo núcleo. No ejecuta comandos ni lee archivos: solo llama a la API. Next.js queda fuera.
- **Sensores:** psutil. VRAM fuera del MVP (ADR 0008).
- **Puente con IA:** el núcleo llama `claude -p --output-format stream-json` por `subprocess`, sin `shell=True`. Entrada: el snapshot. Salida: la explicación. Sin sesión persistente: si el CLI falla, la recomendación por reglas sigue visible.
- **Panel de Deska:** JS puro, sin build. Recibe datos por JSON exportado o pegado y declara `agent.actions` (`read`/`write`, hasta 16; fuente MCP en `deska-paneles.md`). Habla con Deska por `window.deska`, con `postMessage` como puente del SDK (no detallado en `deska-paneles.md`). Sandbox sin sockets ni procesos locales: previo, según `deska-paneles.md`; no verificado para `127.0.0.1`.
- **Collector remoto: descartado para el sábado.**

## 3. Flujo de interacción

1. **Analizar:** el frontend pide el snapshot y abre el SSE.
2. **Explicar:** `POST /api/v1/explain` y el núcleo consulta a `claude -p`.
3. **Liberar:** `POST /api/v1/plan` hace un dry-run con la lista exacta, el riesgo y el beneficio. No toca nada.
4. **Aplicar:** la persona confirma y `POST /api/v1/apply` recibe el `plan_id`. El núcleo mueve a cuarentena y escribe el registro JSON.

Reglas: ninguna acción sin `plan_id` confirmado; solo sale red por el CLI de Claude.

## 4. Decisiones tomadas

| Decisión | Por qué | ADR |
|---|---|---|
| Nunca borrar: cuarentena con registro | Reversible y auditable | 0004 |
| Contrato `report@1` y companion local primero | Mismo JSON local y remoto; cabe en el plazo | 0005 |
| React + Vite, sin Next.js | Estático, un solo backend, SSE más simple | 0006 |
| Un núcleo por máquina y túnel SSH | Un código, sin puertos públicos ni collector | 0007 |
| SSE + POST en vez de WebSocket | Menos código y auth por cookie | 0007 |
| Panel de Deska con JS puro | Los ejemplos de Deska ya no están en el repo; su análisis se retiró en la limpieza (ver git e787b1a). React en panel sin verificar | 0006 |

## 5. Qué se verificó y qué no

Verificado (citado de código de T3 en el ADR 0007; no se re-leyó el repo aquí):
- Bind local y `--lan`: `apps/server/src/cli/config.ts:460-462`.
- Puerto 3773: `apps/server/src/config.ts:30`.
- Túnel SSH: `packages/ssh/src/tunnel.ts:1125`.
- Frontend y WebSocket: `apps/server/src/http.ts:950-984`, `ws.ts:4747`.
- Flags de `claude -p`: confirmados en `claude --help`.

No verificado:
- Ciclo de vida del núcleo remoto al cerrar el túnel; validación de sesión en T3.
- SSE a través de `ssh -L` sin buffering.
- Si el panel de Deska puede llamar a `127.0.0.1`.
- Si Deska ejecuta CLIs de terceros como agentes.
- `claude -p` en la máquina de la demo.
- Servicios en Linux/macOS; bundle con build en Deska.

## 6. Plazo y alcance del sábado

Cierre: **sábado 12 dic 2026, 12:00 p.m.** (bases; la agenda dice 1:00 p.m.). Se planea con 12:00. Equipo de dos.

Rúbrica: resultado 30, agentes 25, consumidor 20, originalidad 15, video 10, Deska +10.

Entra: núcleo local con `plan`/`apply` y cuarentena; frontend con SSE y "Explicar"; panel mínimo de Deska; repo público con README, video de 2 minutos o menos y descripción.

Fuera: collector, `--lan`, flota, multi-tenant, limpieza de cachés por comando, terminal en vivo.

## 7. Pendientes

- Horas por persona; commit de los artefactos.

## Fuentes

- /home/aron/2027/Deskathon/docs/adr/0004-agente-recursos.md
- /home/aron/2027/Deskathon/docs/adr/0005-companion-local-remoto.md
- /home/aron/2027/Deskathon/docs/adr/0006-stack-frontend-escalable.md
- /home/aron/2027/Deskathon/docs/adr/0007-arquitectura-tipo-t3.md
- /home/aron/2027/Deskathon/docs/reglas-concurso/informacion-elemental.md
- /home/aron/2027/Deskathon/docs/plataforma-deska/deska-paneles.md

Endpoints v1 en docs/arquitectura/contrato-report-v1.md
