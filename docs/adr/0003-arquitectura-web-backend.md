---
adr: 0003
titulo: "Decisión: Next.js + backend independiente, y cómo se integra con Deska"
fecha: 2026-12-10
estado: aceptada
relacionados: ["0001"]
---

# Decisión: Next.js + backend independiente, y cómo se integra con Deska

Fecha: 2026-12-10. Producto: **Recorte**. WebFetch hoy: SBX = https://deska.dev/docs/panel-sandbox, MAN = https://deska.dev/docs/panel-manifest, SIGN = https://deska.dev/docs/panel-sign-in. Locales en `docs/`: PAN (`plataforma-deska/deska-paneles`), REELS (`adr/0001-foros-vs-reels`), KPI (`propuestas/kpis-producto-end-to-end`), PRES (`propuestas/presentacion-2min-kpis`), INF (`reglas-concurso/informacion-elemental`).

## 1. Respuesta directa

**Sí, pero el panel de Deska no "usa" ese backend de forma directa si lleva agente.**
Next.js da la URL pública que pide el video [PRES] y no obliga al usuario a instalar `ffmpeg` (criterio consumidor, 20 pts). El backend debe ir aparte porque el render dura minutos y necesita `ffmpeg`.
Lo que se comparte con Deska no es la API: es el **pipeline como CLI** y el **esquema de trabajo y eventos de KPIs**.

## 2. Arquitectura

```
[Web Next.js]  ──HTTP──►  [API + worker]  ──ejecuta──►  [pipeline CLI: recorte]
 formulario, subida,        POST /jobs, GET /jobs/:id,     whisper → agente LLM elige
 tarjetas, KPIs             eventos en SQLite, CORS *      momentos → ffmpeg 9:16 + subs
                                                              ▲
[Panel Deska (agente)] ◄─acciones write─ [agente de la tarea] ─┘ (mismo CLI, local)
```

| Capa | Qué vive ahí |
|---|---|
| Web Next.js | UI: subir video, ajustes, progreso, clips, aprobar/descartar, vista de KPIs. Sin lógica de video. |
| API + worker (un contenedor) | Recibe el video, encola, llama al CLI, guarda estado y eventos. Endpoints `POST /jobs`, `GET /jobs/:id`, `GET /jobs/:id/clips/:clip.mp4`, `POST /events`, `GET /metrics`. |
| Pipeline CLI | `recorte procesar video.mp4 --clips 3 --dur 30 --out reels/` → escribe `job.json`. Aquí está el agente que decide (elige momentos y redacta ganchos con un LLM). |
| Panel Deska | Formulario, `agent.offer`, tarjetas, Extras, `deska.storage` con los eventos [REELS §3]. |

**Contrato compartido** (un solo archivo `contrato.json` en el repo):
- `job.json`: `{ jobId, status, progress, clips: [{ id, start, end, title, hook, caption, file, thumbnail }] }`. Las acciones `add_clip` y `set_status` del panel usan los mismos campos.
- Eventos: `request_created`, `clip_ready`, `clip_accepted`, `clip_edited`, `job_done`, `job_failed`, con ISO 8601 UTC [KPI §4]. Web y panel calculan K1–K5 con la misma función.

## 3. Dos caminos para Deska

**A:** panel con permiso `agent`. El agente de la tarea corre el CLI en la máquina del usuario y reporta con acciones `write`.
**B:** panel sin agente. Declara `network` y `embeds` hacia nuestro host y consume la API o muestra la web.

Lo verificado hoy:
- Sin `agent`, el mismo host puede ir en `network` y `embeds` (`sdk` ≥ 2) [MAN]. La API debe responder `Access-Control-Allow-Origin: *` [SBX].
- No hay `<iframe>`: Deska dibuja el embed encima [SBX]. Corre **sin sesión** (cookies desechables) salvo con `signedInEmbeds` verificado por Deska [SBX, MAN]. Con `embeds`, siempre hay revisión; la carpeta cargada sí los muestra [MAN].
- `agent` excluye `network`, `embeds`, `signedInEmbeds`, `account` y `open-url` **para siempre en ese id** [MAN].

| | A: panel + agente | B: panel sin agente |
|---|---|---|
| Criterios que cubre | 25 (el agente actúa con herramientas) + extra completo: 7 por community panel + 3 por acciones para otros agentes [INF] | Solo hasta 7 del extra; los 25 pts los cubre la web, no el panel |
| Depende de URL pública | No | Sí: API en https, con CORS `*` |
| Claves y costo | Las del usuario (su CLI de agente) y `ffmpeg`/`whisper` locales | Nuestras: clave del LLM, hosting con `ffmpeg` y transcripción (costo no medido) |
| Riesgo técnico | Que la máquina tenga las herramientas; imágenes en una acción `write` sin probar [REELS §5] | Embed sin sesión; subir video desde el panel sin probar; revisión de Deska antes del cierre |
| Esfuerzo (2 días) | Medio día si el CLI ya existe | Medio día con la API lista |

## 4. Recomendación

**MVP: web Next.js + API/worker + CLI, y panel por el camino A.**

La web cubre la URL pública y el criterio consumidor. El panel A suma el extra completo con el mismo CLI. B pierde 3 pts y choca con los embeds sin sesión.

**Cómo dejar B abierto:**
- Usar **ids distintos**: `recorte` para A y `recorte-web` para B, porque `agent` bloquea `network` para siempre en su id [MAN].
- Responder con CORS `*` desde el día 1.
- Login en B: JWT ES256 de Sign in con Deska, validado contra `https://deska.dev/.well-known/jwks.json` (`aud` = id del paquete) [SIGN].

## 5. Riesgos y verificaciones

**Riesgos**
1. El hosting serverless no soporta renders de minutos. Mitigación: contenedor con `ffmpeg` (Railway o Fly). Límites de proveedor no verificados.
2. La transcripción en CPU es lenta. Usar un modelo `whisper` pequeño o una API de transcripción. Costo no verificado.
3. Subir videos grandes a la API. Límite del MVP: 200 MB y 10 min.
4. La revisión de Deska no llega antes del sábado. Se demuestra con la carpeta cargada [MAN].
5. Duplicar lógica entre web y panel. Se evita con un solo contrato y un solo CLI.

**Verificar antes de codificar**
- `sdk` mínimo para `agent`: el manifiesto dice 4; MCP dice 8 para `agent.summary`. Fuente: MAN, PAN §3.
- Que `add_clip` acepte una miniatura por ruta en una acción `write`. No verificado [REELS §5].
- Que el agente de la tarea pueda ejecutar el CLI con el video dentro de su carpeta. No verificado [REELS §3].
- Límite de subida y de tiempo del hosting elegido. No verificado.

## 6. Plan de 2 días

**Día 1**
1. Escribir `contrato.json` (job y eventos), en 30 min.
2. Crear el CLI `recorte`: whisper, LLM que elige momentos, ffmpeg 9:16 con subtítulos y `job.json`. Probarlo con un video de 5 min.
3. Montar la API + worker: `POST /jobs` lanza el CLI; `GET /jobs/:id` lee `job.json`; eventos en SQLite; CORS `*`.
4. Desplegar el contenedor y probar con `curl` desde la URL pública.

**Día 2** (congelar el sábado a las 11:00)
1. Next.js: subida, progreso por polling, tarjetas, aprobar o descartar y vista de K1–K5. Desplegar.
2. Medir la línea base y 5 encargos con la app [KPI §2].
3. Panel A: `panel.json` con `agent`, `offer` que pide ejecutar el CLI y acciones `add_clip`, `set_status` y `finish_job` con el contrato.
4. Grabar el video de 2 min en la URL pública, con el panel al final. Escribir el README con la instalación del panel y entregar.
