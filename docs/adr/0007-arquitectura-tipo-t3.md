---
adr: 0007
titulo: "Arquitectura del companion tipo T3 Code: un núcleo por máquina"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0005", "0006"]
---

# Arquitectura del companion tipo T3 Code: un núcleo por máquina

Base: `docs/adr/0005-companion-local-remoto.md`, `docs/adr/0006-stack-frontend-escalable.md`, `docs/arquitectura/idea-final.md`, y el código de pingdotgg/t3code (rutas citadas abajo).

## Contexto

`0005` dejó local primero y remoto por un collector que recibe `POST`. T3 Code, revisado en su código, resuelve local y remoto con otro patrón: el mismo servidor corre en cada máquina y el acceso remoto es un túnel. Conviene fijar ese patrón antes de implementar, porque simplifica la fase 2.

## Decisión

Un mismo núcleo corre en cada máquina, escucha solo en local y se alcanza por túnel SSH, con emparejamiento de un solo uso y SSE más POST.

1. **Un solo núcleo por máquina.** El mismo código corre local y remoto. Lo remoto no es otro sistema.
2. **Escucha local y puerto fijo.** Bind en `127.0.0.1`; `0.0.0.0` solo con opción explícita tipo `--lan` (T3: `apps/server/src/cli/config.ts:460-462`). T3 usa el puerto 3773 (`apps/server/src/config.ts:30`); nosotros elegimos uno y lo documentamos.
3. **Acceso remoto por túnel SSH.** El núcleo remoto arranca en `127.0.0.1` del servidor y el navegador local entra por `ssh -L` (T3: `packages/ssh/src/tunnel.ts:1125`). Según `05_remote.md` de T3, el túnel detiene el núcleo al desconectar si lo arrancó y lo deja vivo si ya corría; no verificado en código (`tunnel.ts:1693-1737`).
4. **Autenticación por emparejamiento de un solo uso** que da una sesión revocable, con caducidad a los 30 días sin uso (como T3). Sin token fijo de arranque. Decisión nuestra de diseño, no un hecho de T3: la sesión va en cookie `HttpOnly` con `SameSite=Strict`.
5. **Canal: SSE servidor a cliente (snapshot cada 1 a 2 s) y POST para acciones** (`plan`, `apply`, `explain`). No WebSocket, por decisión explícita. Frontend servido por el mismo núcleo (T3: `apps/server/src/http.ts:950-984`), React + Vite, build estático `dist/`.
6. **Fuera del núcleo y del sábado.** El panel de Deska recibe datos por JSON exportado o pegado y actúa por `agent.actions` y `postMessage` (la llamada directa a `127.0.0.1` no está verificada). El collector remoto, `--lan` y la flota quedan para después.

## Alternativas

| Opción | Pro | Contra |
|---|---|---|
| Un núcleo por máquina + túnel SSH (decidido) | Un solo código. Sin puertos públicos ni collector. | Requiere acceso SSH al servidor. |
| Collector con `POST /v1/ingest` (`0005`, fase 2) | Vista central de muchas máquinas. | Tokens por máquina, TLS, almacenamiento y un servicio más. |
| `0.0.0.0` con token fijo | Acceso directo desde la LAN. | Expone el núcleo. Un token filtrado da acceso permanente. |
| WebSocket | RPC bidireccional, suscripciones. T3 lo usa. | Más código. Auth y proxies más delicados. No lo necesitamos. |
| SSE + POST (decidido) | `EventSource` reconecta solo, auth por cookie, menos código, proxies más simples. | Un solo sentido por stream. Sin terminal en vivo. |

WebSocket se justifica en T3 porque es RPC con muchas llamadas y suscripciones (`apps/server/src/http.ts:950-984`, `apps/server/src/ws.ts:4747`). Aquí el flujo es un snapshot hacia el cliente y pocas acciones. Se reabre si entra terminal en vivo.

## Consecuencias

- La fase 2 pasa de collector a túnel SSH. El contrato `report@1` y las rutas `/api/*` no cambian.
- Ciclo de vida del núcleo remoto: por definir; T3 lo describe en `05_remote.md` (no verificado en código).
- Fuera del sábado: collector, `--lan`, flota.
- Sin verificar:
  - Cómo valida T3 la sesión en el handshake.
  - Interfaz del modo web sin host.
  - Relay de T3 Connect.
  - SSE a través de `ssh -L` sin buffering (ya listado en la nota de infraestructura).
  - Llamada del panel de Deska a `127.0.0.1`.

## Relacionados

`0005` y `0006` se mantienen vigentes. `0007` fija la arquitectura del núcleo y el acceso: completa `0005` reemplazando el collector de la fase 2 por túnel SSH como camino por defecto, y no cambia el stack de `0006`.
