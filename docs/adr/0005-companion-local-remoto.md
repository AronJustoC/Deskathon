---
adr: 0005
titulo: "Companion: local primero, remoto después con el mismo contrato"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0004"]
---

# Companion: local primero, remoto después con el mismo contrato

Base: `docs/adr/0004-agente-recursos.md` (idea del agente), `docs/plataforma-deska/deska-paneles.md` (sandbox del panel: sin sockets ni procesos locales), `docs/reglas-concurso/informacion-elemental.md` (rúbrica y plazo).

## Contexto

El companion mide CPU, RAM, disco y procesos en la máquina del usuario (VRAM fuera del MVP, ADR 0008), y recomienda qué liberar. El panel de Deska no puede hacer esas mediciones. Hay que decidir dónde corre el companion en el MVP y cómo se conectará después a servidores remotos, sin rehacer el código.

El plazo es el sábado 12 de diciembre (12:00 p.m. según `informacion-elemental.md`; el cronograma de la agenda dice 1:00 p.m.). Son dos personas.

## Decisión

1. **MVP: solo local.** El companion corre en la máquina del usuario y sirve una web en `127.0.0.1` con token aleatorio. El tiempo real va por SSE desde FastAPI.
2. **Contrato único `report@1`.** La vista local ya consume este JSON. El modo remoto no es otro sistema: es enviar el mismo JSON por `POST` a otro destino.
3. **Remoto después (fase 2):** el agente hace `POST /v1/ingest` por HTTPS, de salida, con token por máquina. El collector guarda en SQLite. El agente solo empuja datos y nunca recibe comandos. Las acciones remotas se ejecutan a mano, por SSH, con confirmación.
4. **Desde el primer día:** `schema: "report@1"` validado con Pydantic, `machine_id` estable, `report_id` UUID para idempotencia, `tenant_id` en el modelo aunque haya un solo tenant, rutas con prefijo `/v1/`.

## Alternativas

| Opción | Pro | Contra |
|---|---|---|
| Solo local (decidido para MVP) | Sin despliegue ni TLS. Cabe en el plazo. | No cubre servidores. |
| Local y remoto desde el inicio | Demo más amplia. | Dos modos en dos días. Tokens, TLS y almacenamiento sin tiempo. |
| Solo remoto | Un solo lugar de datos. | Exige servidor y red antes de tener nada que mostrar. |
| Agente que recibe comandos del collector | Control centralizado. | Convierte el collector en control remoto. Riesgo de seguridad alto. |

## Conexión local (MVP)

- `GET /api/snapshot`: estado actual.
- `GET /api/stream`: SSE, un snapshot cada 1 a 2 s.
- `POST /api/plan`: recibe proceso o ruta y devuelve dry-run con riesgo y beneficio. No toca nada.
- `POST /api/apply`: solo con `plan_id` y confirmación explícita.
- `EventSource` no envía cabeceras. El token va en cookie `HttpOnly` con `SameSite=Strict`, no en `Authorization`.
- Validar la cabecera `Host` para evitar DNS rebinding.

## Conexión remota (fase 2)

- Enrolamiento: el collector crea un token por máquina y tenant. Es revocable.
- Heartbeat: sin reporte en 3 × N s, la máquina aparece como offline.
- Si el collector cae, el agente guarda los últimos reportes y descarta los viejos.
- Escala: SQLite, luego Postgres. Cola (Redis Streams o NATS) solo si el volumen lo exige.

## Consecuencias

- Qué cambia: `0004` queda parcialmente desactualizado. Decía "solo `/proc`" y excluía el tiempo real. Con este ADR, la fuente de datos es psutil más herramientas por SO, y el tiempo real entra en el MVP por SSE. Actualizar `0004` cuando el alcance se confirme.
- Qué queda fuera del MVP: remoto, cuentas, multi-tenant real, colas.
- Por verificar:
  - Si el panel de Deska (HTTPS) puede llamar a `127.0.0.1` sin bloqueo de contenido mixto o de red privada del navegador. Cambia cómo se conectan panel y companion.
  - Mapeo proceso a programa en Windows (servicios, svchost): frágil, medir antes de prometerlo.
  - VRAM: fuera del MVP (ADR 0008). Post-MVP: psutil no la mide; requiere herramientas por fabricante.
  - Lista protegida de procesos críticos antes de cualquier `apply`.

## Relacionados

Completa la idea de `0004`. `0004` sigue vigente en su objetivo; esta decisión fija la arquitectura. El stack del frontend se decide en `0006`.
