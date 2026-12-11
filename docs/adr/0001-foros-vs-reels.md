---
adr: 0001
titulo: "Decisión: editor de foros vs creador de reels como panel de Deska"
fecha: 2026-12-10
estado: aceptada
relacionados: []
---

# Decisión: editor de foros vs creador de reels como panel de Deska

Fecha: 2026-12-10. Base: `docs/investigacion/investigacion-foros-vs-reels.md` (INV), `docs/plataforma-deska/deska-paneles.md` (PAN), `docs/propuestas/propuestas-paneles-ecommerce.md` (PROP), `docs/propuestas/producto-agentes-no-tecnicos.md` (ENC). Restricciones releídas hoy con WebFetch en: MCP = https://deska.dev/docs/panel-mcp, SBX = https://deska.dev/docs/panel-sandbox, MAN = https://deska.dev/docs/panel-manifest, SDK = https://deska.dev/docs/panel-sdk.

## 1. Veredicto

**Creador de reels desde video largo, con el agente haciendo todo el trabajo sobre el archivo local. El editor de foros se descarta.**

1. **El foro necesita red y el agente la prohíbe.** Un paquete con `agent` "reaches no site of its own or anyone else's" y no puede declarar `network`, `embeds`, `signedInEmbeds`, `account` ni `open-url`. Además, una vez declarado `agent` en un id, ninguna versión posterior puede añadirlos [MAN, MCP]. Un panel de foro sin agente pierde el criterio "los agentes hacen el trabajo" (25 puntos) [ENC §1].
2. **El video no tiene que pasar por el panel.** Los agentes corren en la computadora de la persona, en tareas supervisadas locales [MCP]. El panel solo maneja texto (ajustes, ruta, textos de clips) y miniaturas. Las miniaturas entran como imagen: el agente da la ruta de un PNG/JPEG/WebP de hasta 10 MB dentro de la carpeta de la tarea, y el panel recibe un `Blob` [MCP]. Con eso, el límite de 32 MB por archivo de `deska.files` [SDK, SBX] no aplica al video.
3. **Hay mercado y ya tenemos el motor.** Opus Clip, Vizard y Submagic cobran por minuto subido (precios no verificados). `ffmpeg`, `whisper-cli` y la skill `creador-de-reels` ya están en este entorno [INV, tablas B y activos]. El foro, en cambio, compite con editores que Discourse y Flarum ya incluyen [INV, tabla A].

Frente a Vitrina [PROP §1]: Reels tiene el mismo patrón (`agent` sin `network`, acciones `write`, resultado terminado), pero su entregable es más vistoso para el video de demo. Su punto débil es mayor: depende de herramientas locales y de un render lento.

## 2. Por qué el editor de foros no es viable

**Bloqueo exacto.** Publicar, leer hilos o moderar exige `fetch` al host del foro. La red solo llega a hosts declarados en `network`, por https y con `Access-Control-Allow-Origin: *` [SBX]. Pero `network` es incompatible con `agent` [MAN, MCP]. Por tanto:

- **Con agente:** el panel no habla con el foro. El agente podría publicar con sus propias herramientas (API del foro, navegador), pero eso no lo aporta el panel. Tampoco hay activos para foros en el entorno [INV].
- **Sin agente:** el panel habla con el foro solo si el foro tiene CORS abierto, que casi ninguno configura [INV, restricciones A]. Además, necesita guardar una API key del foro y no tiene agente.

**Variante viable (técnicamente): "foro sin red".** Es un editor Markdown empaquetado (Milkdown o Tiptap copiados al paquete, sin CDN [SBX]; no verificado que corran sin wasm). El agente redacta el borrador con una acción `write`, el usuario copia el resultado (`clipboard-write`) o lo exporta como `.md` (`files.save`, desde un clic) y lo pega en su foro. Funciona, pero aporta poco: es el editor que ya trae el foro más un chat. Tiene el mismo riesgo de "es solo texto" que Mostrador [PROP §2]. No la recomiendo.

## 3. MVP de reels en 2 días

**Nombre de trabajo:** Recorte.

**Entrada y salida**

| Qué | Formato | Dónde vive | Pasa por el panel |
|---|---|---|---|
| Video largo | `mp4`/`mov`/`mkv` | Carpeta de trabajo de la tarea (el usuario lo copia ahí) | **No**: solo su nombre o ruta como texto |
| Ajustes | duración (15/30/60 s), nº de clips (1-5), idioma, subtítulos sí/no | `deska.storage` | Sí, texto |
| Transcripción | `.srt`/`.json` | Carpeta de la tarea | No |
| Miniatura por clip | PNG ≤10 MB | Carpeta de la tarea → `Blob` en el panel → `deska.files.put` | Sí, como imagen [MCP] |
| Reels finales | MP4 1080x1920 | Carpeta de la tarea, `reels/` | No: el panel muestra nombre y ruta para copiar |

**Qué hace el panel**

1. Muestra un formulario con el nombre del video y los ajustes. La ruta se escribe o pega como texto, porque el panel nunca recibe rutas de archivos elegidos [SDK: "Paths and tokens are never exposed"].
2. "Preparar encargo" arma el prompt (instrucciones, ruta, ajustes y nombres de acciones) y llama a `deska.agent.offer({ text })` (≤8.000 chars) [MCP]. El usuario pulsa "Send to task" y confirma: son 3 clics [ENC §2].
3. Escucha `agent.action` (registrado antes de `ready()`), valida, guarda en `storage` y responde en menos de 30 s [MCP].
4. Muestra el estado en el panel y en Extras (`extras.set({state, progress})`) y una tarjeta por clip: miniatura, inicio y fin, gancho y texto del subtítulo. Cada clip tiene "Aprobar" o "Descartar" y "Copiar ruta". Al final envía `notify`.
5. Exporta una ficha de publicación (títulos, descripciones y hashtags) en `.md` con `files.save` desde un clic.

**Acciones del agente** (todas `write`, para que Dex también pueda usarlas [MCP]; `sdk` 8 por `agent.summary`):

- `set_status` `{ step, progress, message }`
- `add_clip` `{ id, start, end, title, hook, caption, file, thumbnail }`: `thumbnail` es la ruta de un PNG en la carpeta de la tarea.
- `finish_job` `{ ok, summary, error? }`

`permissions: ["agent", "notify", "clipboard-write"]`, sin `network`. Si hacen falta clips aprobados en una segunda pasada, el usuario pulsa "Renderizar aprobados" y eso hace otro `offer`. Se evita una acción `read`, porque pausa la tarea para aprobación [MCP].

**Qué hace el agente** (con sus herramientas, fuera del panel):

1. Transcribe con `whisper-cli`.
2. Elige 1-5 momentos con buen gancho, usando el texto y los silencios.
3. Corta y recorta a 9:16 con `ffmpeg` y quema subtítulos con `ffmpeg`. HyperFrames queda para la fase 2, por tiempo de render.
4. Saca una miniatura por clip con `ffmpeg -frames:v 1`.
5. Llama a `add_clip` por cada clip y cierra con `finish_job`.

**Límite de tamaño y cómo se evita el de 32 MB**

- El límite de 32 MB es de `deska.files` y `files.save` [SDK]. El video nunca entra en `deska.files`: el agente lo lee por ruta y el panel solo recibe texto y PNG. Tampoco sirve `offer`, que solo acepta imágenes PNG/JPEG/WebP [MCP].
- **Límite propuesto para el MVP:** video de hasta 20 min y 2 GB, por el tiempo de transcripción y render, no por Deska. Es una regla del producto; hay que medirla en la demo.
- **¿Puede el agente leer archivos locales del usuario?** Confirmado: el agente corre en la computadora de la persona [MCP], y Deska lee imágenes solo dentro de la carpeta de trabajo de la tarea [MCP]. **No confirmado por Deska:** que el agente lea archivos fuera de esa carpeta. Eso depende de su CLI (Claude Code, Codex) y sus permisos; la doc no lo dice [MCP]. Mitigación: pedir que el video esté en la carpeta del proyecto de la tarea.
- **No confirmado:** reproducir el MP4 final dentro del panel. La política permite `blob:` para medios [SBX, SDK], pero el agente no puede enviar video al panel. El usuario tendría que elegir el archivo con `<input type="file">` [SBX] y, si quiere conservarlo, debe pesar ≤32 MB. Para el MVP basta miniatura más ruta.

**Plan:** jueves, `panel.json`, formulario, `offer` y tarjetas con datos falsos. Viernes, el agente punta a punta con un video de 5 min, Extras, exportación y capturas. Sábado, video de demo y README.

## 4. Tabla de decisión

| Opción | Viabilidad técnica | Valor para no técnicos | Dependencia externa | Esfuerzo | Encaje con Deska |
|---|---|---|---|---|---|
| Foro en panel (con red, sin agente) | Baja: exige CORS abierto en el foro y guardar su API key [SBX] | Medio | Alta: API y CORS del foro | 2+ d | Bajo: sin agente pierde 25 puntos [ENC §1] |
| Foro sin red (editor + agente, exporta `.md`) | Alta (editor empaquetado no verificado sin wasm) | Bajo: "es solo texto" | Ninguna | 1 d | Medio |
| **Reels con agente** | **Alta**: video por ruta, solo PNG y texto al panel [MCP] | **Alto**: resultado visible y terminado | Media: `ffmpeg` y `whisper-cli` locales | 2 d | **Alto**: `agent`, acciones `write`, Extras |
| Reels solo local (panel sin agente) | Nula: sin wasm no hay `ffmpeg.wasm` ni whisper [SBX]; el video >32 MB no cabe en `files` | Alto si funcionara | Ninguna | n/a | Bajo |

## 5. Riesgos y preguntas abiertas

1. **Entorno del usuario no técnico.** El valor depende de que su máquina tenga `ffmpeg`, `whisper-cli` y un modelo, y de que haya una CLI de agente o tokens de Deska Harness [ENC gap 2]. ¿La demo corre en esta máquina y el README lo declara como requisito?
2. **¿Las imágenes de `add_clip` se aceptan en una acción `write`?** MCP describe que el agente entrega imágenes por ruta "per call" (hasta 10), pero no está probado en una `write`. Si falla, la tarjeta muestra solo texto y ruta. Probarlo primero el jueves.
3. **Calidad y tiempo.** Una tarea de 20 min de video puede tardar más de lo aceptable y elegir malos momentos. Mitigación: limitar la demo a un video corto y mostrar el progreso en Extras.
