# Investigación: (A) editor de foros avanzado vs (B) creador de reels desde video largo, como panel de Deska

Consulta: 2026-12-10. Estrellas y licencias leídas con `gh api` ese día (verificadas). Precios salen de snippets de búsqueda web de terceros, no de páginas oficiales: **no verificado**. Restricciones de Deska: `/home/aron/2027/Deskathon/docs/plataforma-deska/deska-paneles.md`. Formato como `/home/aron/2027/Deskathon/docs/investigacion/investigacion-ecommerce.md`.

## Resumen

1. B es más viable: el panel solo necesita formulario, vista previa y guardado, y el trabajo pesado (whisper, ffmpeg, HyperFrames) ya existe en este entorno y lo puede hacer un agente.
2. A choca de frente con Deska: un foro vive en un host remoto, y un panel con permiso `agent` no puede declarar `network`; sin agente se pierde la gracia de "delegar".
3. El editor de foros avanzado no es un hueco real: Discourse, Flarum y Circle ya traen editor; las librerías (Tiptap, Lexical, Milkdown, ProseMirror, todas MIT) son reutilizables, pero el valor está en moderación y red, justo lo bloqueado.
4. B tiene mercado probado (Opus Clip, Vizard, Submagic, Descript) con cobro por minuto; el hueco es el flujo local y delegado al agente, sin subir el video a un SaaS.
5. Riesgo de B: el video no pasa por el panel (sin descargas, 32 MB por archivo en `files`, 64 KB por llamada del agente); el panel debe manejar rutas y metadatos, no el binario.

## Tabla A: foros (productos y repos)

| Nombre | Qué resuelve / qué le falta | Fuente | Estrellas o precio |
|---|---|---|---|
| Discourse | Foro completo con chat, eventos, DM; editor Markdown propio. Vende alojamiento y moderación; el editor está atado a su plataforma | S1, S2 | 48187 estrellas, GPL-2.0; hospedado desde ~100 USD/mes (no verificado) |
| Flarum | Foro ligero con extensiones; ecosistema menor | S3 | 6772 estrellas (flarum/framework), MIT; gratis autoalojado |
| phpBB | Foro clásico PHP | S1 | 2115 estrellas, GPL-2.0 |
| Circle | Comunidad de pago: espacios, cursos, miembros | S2 | Professional ~89, Business ~199 USD/mes (no verificado) |
| Discord (foros) | Canales tipo foro dentro del servidor | S1 | Gratis; editor y planes de pago no leídos (no verificado) |
| Reddit-like | No investigado en esta pasada | - | no verificado |
| ueberdosis/tiptap | Editor rico headless sobre ProseMirror | https://github.com/ueberdosis/tiptap | 39269, MIT |
| facebook/lexical | Framework de editor de texto | https://github.com/facebook/lexical | 24088, MIT |
| milkdown/milkdown | Editor Markdown WYSIWYG por plugins | https://github.com/milkdown/milkdown | 12129, MIT |
| ProseMirror/prosemirror | Base de varios editores | https://github.com/ProseMirror/prosemirror | 8689, MIT |
| Ionaru/easy-markdown-editor | Editor Markdown simple | https://github.com/Ionaru/easy-markdown-editor | 3095 (licencia no leída) |

Qué les falta (según las fuentes y el análisis, no medido): ninguno cubre "editar un foro desde un asistente sin tocar el servidor". Reutilizar un editor dentro de un panel exige empaquetarlo como JS local (sin CDN, sin wasm; no verificado que Tiptap/Lexical corran en el sandbox).

## Tabla B: reels desde video largo

| Nombre | Qué resuelve / qué no | Fuente | Estrellas o precio |
|---|---|---|---|
| Opus Clip | Clips cortos con IA, cobra por minuto de video subido | S4 | Starter ~15 USD/mes, 150 min; Pro ~29, 300 min (no verificado) |
| Vizard | Mismo modelo por minuto, API y 4K en planes de pago | S4 | no verificado |
| Submagic | Centrado en subtítulos, cobra por video | S4 | ~19 a 39 USD/mes (fuentes discrepan, no verificado) |
| Descript | Suite de edición por texto, minutos + créditos IA | S4 | Creator ~24 USD/mes (no verificado) |
| CapCut | No leído en esta pasada | - | no verificado |
| openai/whisper | Transcripción | https://github.com/openai/whisper | 114482, MIT |
| ggml-org/whisper.cpp | Whisper en C/C++, base de `whisper-cli` | https://github.com/ggml-org/whisper.cpp | 56086, MIT |
| SYSTRAN/faster-whisper | Whisper rápido | https://github.com/SYSTRAN/faster-whisper | 27410, MIT |
| m-bain/whisperX | Timestamps por palabra (útil para subtítulos) | https://github.com/m-bain/whisperX | 26648, BSD-2 |
| Breakthrough/PySceneDetect | Detección de escenas | https://github.com/Breakthrough/PySceneDetect | 5804, BSD-3 |
| alibaba-damo-academy/FunClip | Recorte por texto de transcripción | https://github.com/alibaba-damo-academy/FunClip | 6689, MIT |
| SamurAIGPT/AI-Youtube-Shorts-Generator | Shorts desde YouTube con LLM | https://github.com/SamurAIGPT/AI-Youtube-Shorts-Generator | 6771, MIT |
| mifi/lossless-cut | Cortes sin recodificar | https://github.com/mifi/lossless-cut | 46926, GPL-2.0 |
| google-ai-edge/mediapipe | Detección de rostro para encuadre 9:16 | https://github.com/google-ai-edge/mediapipe | 38099 (licencia no leída) |
| heygen-com/hyperframes | HTML a video (render de subtítulos y capas) | https://github.com/heygen-com/hyperframes | 98351, Apache-2.0 |
| ffmpeg/ffmpeg | Cortes, recorte 9:16, mezcla | https://github.com/ffmpeg/ffmpeg | 69188 (licencia no leída) |

Qué no hacen los SaaS (análisis propio): subir el video completo a un tercero, cobrar por minuto, poco control del estilo propio.

## Restricciones de Deska por opción

| Opción | Qué bloquea | Cómo se resuelve |
|---|---|---|
| A | `agent` es incompatible con `network` (sec. 9 de plataforma-deska/deska-paneles.md): un panel que habla con el foro no puede dar acciones al agente | Elegir uno: panel con `network` a un host de foro (sin agente) o panel de borradores con agente que publica por otra vía (otro servicio). No hay solución limpia |
| A | Autenticación: `account` también es incompatible con `agent`; token vive 10 min | Sign in con Deska solo identifica; el foro necesita su propia clave/API, que no debe guardarse en el panel |
| A | Red: máx 20 hosts https exactos con CORS abierto; la mayoría de foros no lo configuran | Proxy propio con CORS (otro servicio que mantener) |
| A | Moderación (borrar, banear) requiere permisos del foro y confirmación humana | Solo acciones `write` con revisión; no cabe en 30 s ni en 16 acciones si el foro es grande |
| A | Editor avanzado: sin CDN, sin wasm, sin iframes | Empaquetar Tiptap/Lexical como JS local; peso máximo 20 MB de código |
| B | Sin wasm ni workers: no hay ffmpeg.wasm ni whisper en el navegador | Todo el procesamiento lo hace el agente o un servicio externo |
| B | Sin descargas directas; `files.save` solo desde un clic, 32 MB por archivo | El reel final queda en disco por el agente; el panel muestra ruta y guarda metadatos (clips, tiempos, textos) en `deska.storage` |
| B | Lectura del agente ≤65.536 caracteres y 10 imágenes; 30 s por respuesta | Acciones asíncronas: `iniciar_reel` (write) y `estado_reel` (read), con transcripción por tramos |
| B | `agent` excluye `network`, `open-url`, `account` | No hace falta red: el agente corre local; no publicar desde el panel (publicar queda a una skill/MCP aparte) |
| B | Panel debe llevar screenshots y pasar revisión (usa `agent`) | Preparar 1-5 capturas; revisión siempre aplica a paneles con agente |

Reparto en B. Panel: seleccionar video (ruta), ajustes (duración, estilo, subtítulos), lista de clips candidatos con vista de texto y marcas de tiempo, aprobar o descartar, estado del trabajo. Agente: transcribir (whisper), detectar escenas y momentos, cortar y recortar 9:16 (ffmpeg), subtítulos y render (HyperFrames o Kdenlive), guardar el MP4.

## Activos existentes en este entorno

Revisado con `which` y listado de `~/.claude/skills`:

| Activo | Para qué sirve | Estado |
|---|---|---|
| `ffmpeg` (/home/linuxbrew/.linuxbrew/bin/ffmpeg) | Cortes, recorte 9:16, mezcla | presente |
| `whisper-cli` (/home/linuxbrew/.linuxbrew/bin/whisper-cli) | Transcripción local | presente; modelo no verificado |
| skill `creador-de-reels` | Reel 1080x1920 con voz, subtítulos y HyperFrames | presente |
| skill `creador-de-reels-replica` | Replicar un reel con otro estilo | presente |
| skill `hyperframes`, `hyperframes-cli`, `hyperframes-registry` | Render HTML a video | presente |
| skill `ffmpeg-skill`, `media-use`, `editar-audio`, `quitar-repeticiones-audio` | Medios y limpieza de audio | presente |
| MCP `kdenlive` (add_clip, split_clip, add_subtitle, detect_silence_tool...) | Edición de línea de tiempo | disponible |
| MCP `higgsfield` (reframe, video_analysis, editing_room_*) | Reencuadre y análisis, de pago/créditos | disponible, no probado |
| faster-whisper, PySceneDetect (`scenedetect`) | No instalados | ausentes |

Para foros no hay ningún activo equivalente en el entorno.

## Recomendación

B. Primero un panel mínimo con 2 acciones de agente (`iniciar_reel`, `estado_reel`) sobre `whisper-cli` + `ffmpeg` + `creador-de-reels`. A queda descartada para esta fase por el conflicto `agent` vs `network`.

## Fuentes

- S1 https://www.accuwebhosting.com/blog/discourse-vs-flarum-vs-phpbb/
- S2 https://discourse.org/compare/circle
- S3 https://dev.to/selfhostingsh/discourse-vs-flarum-which-forum-to-self-host-470g
- S4 https://www.opus.pro/blog/best-ai-video-editors ; https://resources.rework.com/tools/ai-video/best-ai-video-repurposing-tools-2026 ; https://www.castmagic.io/blog/opus-clip-alternatives ; https://startupik.com/ai-video-clipping-cost-per-published-clip/
- Precios de circle: https://www.itechguides.com/best/community-platforms/
- Hosting Discourse: https://toolradar.com/guides/best-forum-software
- Deska: https://deska.dev/docs/panel-mcp , https://deska.dev/docs/panel-errors , https://deska.dev/docs/panel-debugging (vía plataforma-deska/deska-paneles.md)
- Repos: las URLs de GitHub de las tablas.

Nota: las páginas de fuentes S1-S4 se leyeron solo como resumen de búsqueda, no completas.
