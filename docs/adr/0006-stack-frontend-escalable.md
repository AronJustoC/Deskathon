---
adr: 0006
titulo: "Stack: React + Vite en la web local; Next.js fuera del MVP"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0005"]
---

# Stack: React + Vite en la web local; Next.js fuera del MVP

Base: `docs/adr/0005-companion-local-remoto.md` (conexión local y remota), `docs/plataforma-deska/analisis-paneles-ejemplo.md` (los 22 paneles de ejemplo son JS puro con módulos ES; ninguno usa React; el README declara "No build step").

## Contexto

La web local del companion necesita tiempo real (SSE) y un dashboard con gráficas. Más adelante puede existir un SaaS multiusuario. Hay que elegir el framework del frontend sin rehacerlo después.

## Decisión

1. **Web local del companion:** React + Vite. `vite build` genera `dist/` estático, que FastAPI sirve. El usuario final no necesita Node; solo el build. En desarrollo, `vite dev` con proxy a `/api`.
2. **Panel de Deska:** JS puro, sin build, con el SDK de Deska. Muestra resumen, recomendaciones y botones de aprobación. No es la web del companion.
3. **Next.js:** fuera del MVP. No hace falta para dashboard autenticado ni para tiempo real. Se reconsidera solo para una landing pública, y en ese caso va aparte.
4. **SaaS futuro:** React + Vite estático, más API FastAPI con autenticación (OIDC o sesiones). El frontend lee solo de la API, nunca de la base.

## Alternativas

| Opción | Pro | Contra |
|---|---|---|
| React + Vite (decidido) | Build simple, estático, se escala con CDN. El backend ya es FastAPI. | Dos frontends: web local y panel Deska. |
| Next.js desde el inicio | SSR, rutas de servidor, ecosistema grande. | Runtime Node. Dos backends si las route handlers compiten con FastAPI. Más trampas con SSE (streaming, buffering de proxy, límite de conexiones). Sin ganancia para una web local. |
| Next.js con `output: 'export'` | Estático como Vite. | Pierde las funciones de servidor que motivaron Next. Sin ventaja frente a Vite. |
| JS puro sin framework | Cero build. | Más código a mano para estado y gráficas, con dos personas y poco tiempo. |

## Cómo se conecta el navegador

- El navegador conecta directo a FastAPI con `EventSource`, sin pasar por ningún framework de servidor.
- `EventSource` no envía `Authorization`: el token va en cookie `HttpOnly` y `SameSite=Strict` (ver `0005`).
- Para proxies (nginx, si aplica después): `X-Accel-Buffering: no` y sin compresión en la ruta SSE.
- HTTP/1.1 limita a 6 conexiones SSE por dominio: una sola conexión por pestaña.

## Consecuencias

- Qué cambia: un solo lenguaje de build (Node solo en desarrollo y CI), un solo backend (FastAPI).
- Qué queda fuera: SSR, SEO, landing pública. Si llega el caso, se agrega una app Next.js aparte sin tocar la web local.
- Por verificar:
  - Que el panel de Deska acepte cualquier bundle propio. La documentación de paneles no lo prohíbe, pero los ejemplos usan JS puro. No se usa build en el panel hasta verificarlo.
  - Librería de gráficas: uPlot para series en vivo (más rápida) o Recharts (más simple con React). Elegir al implementar.

## Relacionados

Depende de `0005`. El tiempo real y la conexión local están en `0005`; este ADR fija solo el framework del frontend.
