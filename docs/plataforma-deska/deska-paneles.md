# Construir paneles de Deska (community panels)

Convenciones: cada dato lleva su fuente entre corchetes (las URLs completas están en la sección 11). Los datos marcados **[previo]** vienen de la verificación previa del encargo y no se re-leyeron en esta pasada (páginas de manifiesto y SDK: no leídas aquí).

Abreviaturas de fuente: ERR = https://deska.dev/docs/panel-errors, EXT = https://deska.dev/docs/panel-extras, SIGN = https://deska.dev/docs/panel-sign-in, MCP = https://deska.dev/docs/panel-mcp, THEME = https://deska.dev/docs/panel-theming, ROOMS = https://deska.dev/docs/panel-rooms, TUT = https://deska.dev/docs/tutorial-first-panel, EJ = https://deska.dev/docs/panel-examples, PUB = https://deska.dev/docs/panel-publishing, DBG = https://deska.dev/docs/panel-debugging, AG = https://deska.dev/docs/agents, STORE = https://deska.dev/docs/store, REPO = https://github.com/0xPasho/deska-panels-examples

## 1. Qué es un panel y dónde corre

- Un panel es una carpeta de archivos web con un `panel.json` en la raíz. No hay paso de build ni servidor [TUT].
- Corre en un marco aislado (sandbox); solo habla con Deska mediante `window.deska` y se estiliza con los tokens de tema [REPO].
- Sandbox: `sandbox="allow-scripts allow-forms"`, `frame-src none`, sin popups, cámara, micrófono, ubicación ni descargas **[previo]**.

## 2. Inicio rápido

Estructura mínima [TUT]:

```
my-first-panel/
  panel.json
  index.html   (carga /__deska/sdk.js como script clásico antes de tu módulo)
  app.css
  app.js
  icon.svg
```

- `/__deska/sdk.js` lo sirve Deska; no va en tu carpeta [TUT].
- Manifiesto del tutorial: `schema` 1, `id`, `name`, `version`, `description`, `author`, `icon`, `category` "other", `permissions` [], `network` [], `sdk` 1, `contributes.panel` con `entry`, `scope` "workspace" y `size` [TUT].
- Primera llamada siempre `await deska.ready()`; guardar estado con `deska.storage` [TUT].
- Cargar: en Deska, "Build a panel" > "Load a folder"; recarga al guardar [TUT, DBG].
- Alternativas: servidor dev en `http://localhost:PUERTO` o `127.0.0.1` (salta las reglas de política: probar siempre la carpeta real) y herramienta preview de Node 20+ (`npm run preview -- ruta`, por defecto `http://127.0.0.1:5170/`) [DBG].
- Carpetas con 5.000 archivos o más se rechazan al cargarlas [DBG].

## 3. panel.json

| Campo | Requerido | Tipo / límite | SDK mín. | Fuente |
|---|---|---|---|---|
| `schema` | sí | número, valor 1 | - | [previo], TUT |
| `id` | sí | 3-40 chars: minúsculas, dígitos, guiones; permanente tras enviar | - | [previo], TUT |
| `name` | sí | máx 40; fijo tras el primer envío | - | [previo], PUB |
| `version` | sí | semver; debe superar a todas las anteriores | - | [previo], PUB |
| `description` | sí | máx 140, una línea | - | [previo] |
| `author` | sí | máx 40 | - | [previo] |
| `icon` | sí (ejemplo lo usa) | ruta a archivo (`icon.svg`) | - | TUT |
| `color` | no leído | no leído | - | no leído |
| `category` | sí | `productivity`, `media`, `dev`, `ambient`, `other` | - | [previo] |
| `permissions` | no | `notify`, `open-url`, `clipboard-write`, `account`, `agent` (+ `rooms`, `sync`, ver 4) | - | [previo], MCP, ROOMS |
| `network` | no | máx 20 hosts https exactos | - | [previo] |
| `embeds` | no | máx 10 | 2 | [previo] |
| `signedInEmbeds` | no | requiere `embeds` | no leído | [previo] |
| `goesWith` | no | máx 6 ids | no leído | [previo] |
| `account` | con permiso `account` | `privacy` (https, obligatorio), `events` (https opcional, debe estar en `network`) | 4 | [previo], SIGN |
| `agent` | con permiso `agent` | `summary` (1-200, opcional), `actions` (hasta 16) | **8** (ver contradicciones) | MCP |
| `sdk` | sí | entero | - | TUT |
| `contributes.panel` | sí | `entry` (.html), `scope` `workspace`/`global`, `size.width/height` 120-4000 (default 720x540) | - | [previo], TUT |
| `contributes.extras` | no | `title` máx 40 (no puede parecer de Deska), `view` opcional, `keepAlive` (sdk 3), `sizes` (sdk 5: `compact`, `regular`, `large`) | 3 / 5 | EXT |
| `contributes.rooms` | no | `maxMembers` (2-16), `seats` opcional (1-8 nombres) | 8 | ROOMS |

Todas las URL del manifiesto de cuenta: https, con host, sin puerto/usuario/clave, máx 2.048 chars [SIGN].

`agent.actions[]` [MCP]: `name` (minúscula inicial, hasta 40 en total, minúsculas/dígitos/`_`, único), `description` (1-300), `kind` (`read`|`write`), `input` (esquema objeto), `output` (obligatorio en `read`, prohibido en `write`).

## 4. Permisos

| Permiso | Cuándo se pide | Fuente |
|---|---|---|
| `notify` | no leído en esta pasada (instalación vs primer uso) | no leído |
| `open-url` | no leído | no leído |
| `clipboard-write` | no leído | no leído |
| `account` | primer uso (no en instalación); aparece en "Asks first" | SIGN |
| `agent` | interruptor al instalar/actualizar (desde desktop 2.9.0), activo por defecto | AG |
| `sync` | **Aparece en el SDK, no en la tabla de manifiesto leída; verificar.** | [previo] |
| `rooms` (no estaba en tu lista) | declarado en manifiesto; sin él: `permission_denied` | ROOMS |

- Declarar `contributes.extras` no necesita permiso [EXT].
- Un panel que solo declara `rooms` es "Deska-only": no puede sumar otros accesos ni `agent` después [ROOMS, MCP].
- Las actualizaciones que añaden permisos o sitios se vuelven a preguntar [PUB].

## 5. SDK `window.deska`

Datos generales: argumentos de llamada 64 KB serializados, anidado máx 32 niveles; nombre de método máx 32 chars; id de llamada máx 64 [ERR]. Límite 20 llamadas/s por frame (media, ráfagas de 40) [ERR; **[previo]** decía 20/s].

| Método | Firma y límites | Permiso | SDK mín. | Fuente |
|---|---|---|---|---|
| `ready()` | promesa; `init.permissions` lista permisos concedidos; `deska.place` = `panel`/`extras` | - | - | TUT, SIGN, EXT |
| `storage` | `get/set/remove`; clave 1-256; valor JSON hasta 32 MB (64 KB por llamada si sdk < 7); 50 MB por paquete | no leído | 3 (eventos `storage`) | ERR, EXT |
| `files` | `put`, `save(nombre ≤120)`; 32 MB por archivo, 256 MB y 2.000 archivos por paquete, 1 GB en total | no leído | no leído | ERR |
| `setTitle(t)` | 1-60 chars; máx 4/s (excedentes no se aplican) | no leído | - | ERR |
| `notify` | título ≤80, cuerpo ≤240; una cada 10 s | `notify` | - | ERR, [previo] |
| `openUrl(url)` | https, ≤2.048; una por segundo; requiere foco (`not_focused`) | `open-url` | - | ERR, DBG |
| `clipboard` | texto ≤64 KB; imagen PNG/JPEG ≤32 MB (`writeImage`) | `clipboard-write` | - | ERR |
| `extras.set(campos)` | `state` ≤60, `progress` 0-1, `until` ms epoch, `control` `play/pause/start/stop`; 20/s por frame; `null` borra; valor inválido rechaza todo | `contributes.extras` | 3 | EXT |
| `extras.keepRunning(on)` | requiere `keepAlive`, si no `permission_denied`; máx 3 páginas retenidas; 10 s para pedirlo | - | 3 | EXT |
| `send(data)` | mensaje entre marcos del mismo paquete; evento `message` | no leído | 3 | EXT |
| `embed.attach` | devuelve embed con `remove()` y `setMuted(true)` (desktop 1.36.0); lados 0-8.000 px; 4 a la vez por página | `embeds` en manifiesto | 2 | ERR, EXT |
| `account.signIn({name?,email?,username?,avatar?})` | llamar desde un clic; devuelve `{token, expiresAt, sub, ...}` | `account` | 4 | SIGN |
| `account.token()` | sin prompt; token vive 10 min; 30/min por cuenta | `account` | 4 | SIGN, ERR |
| `agent.respond(callId, result)` | 30 s; solo una vez; lectura ≤65.536 chars y 10 imágenes | `agent` | 8 | MCP, ERR |
| `agent.offer` | texto ≤8.000, ≤6 imágenes | `agent` | no leído | ERR |
| `sync` | no leído / sin documentación leída | ver sec. 4 | no leído | no leído |
| `rooms.*` | `create/invite/join/leave/list/get/recent`, `send`, `doc.get/apply`, `act`, `log`, `presence.set` | `rooms` | 8 | ROOMS |

Eventos con `deska.on()` [varias]: `theme` (THEME), `account` `{signedIn}` (SIGN), `agent.action` (registrar antes de `ready()`, MCP), `extras.control`, `message`, `storage`, `frames` (EXT), `rooms.doc|action|message|members|presence` (ROOMS).

Tema: `deska.theme.mode` (light/dark) y 16 variables `--deska-*` (`--deska-bg`, `--deska-surface`, `--deska-text`, `--deska-accent`, `--deska-on-accent`, `--deska-border`, `--deska-focus`, `--deska-danger`, `--deska-radius`...) [THEME].

## 6. Códigos de error y límites de tasa [ERR]

Códigos: `not_ready`, `unknown_method`, `permission_denied`, `invalid_args`, `rate_limited`, `too_large`, `storage_full`, `not_focused`, `declined`, `host_error`, `not_signed_in`, `timeout`.

| Límite | Valor |
|---|---|
| Llamadas | 20/s media, ráfaga 40 -> `rate_limited` |
| Mensajes por frame | más de 400 en 1 s -> el panel se detiene |
| Movimientos de embed | 1.200/s aplicados; más de 6.000 en 1 s -> se detiene |
| `notify` | 1 cada 10 s |
| `openUrl` | 1 por segundo |
| `setTitle` | 4 por segundo |
| `account.token` | 30/min por cuenta |

Errores de `rooms.doc.apply` van como valor, no excepción: `conflict`, `invalid`, `too_large`, `forbidden`, `rate_limited`, `gone` [ROOMS]. Errores de rooms: `offline`, `no_room`, `declined`, `permission_denied` [ROOMS]. Errores de acción `write` del agente: `invalid`, `conflict`, `not_found`, `failed` [MCP].

## 7. Sandbox y reglas

- Prohibido: `localStorage`/cookies (`SecurityError`; usar `deska.storage`), popups, alert, descargas (`<a download>` no hace nada; usar `deska.files.save` desde un clic), iframes (`frame-src none`), CDN y scripts remotos, `eval`, wasm [DBG, REPO, previo]. Sin frames, workers ni scripts remotos [REPO].
- Red: solo hosts https declarados en `network`, con CORS abierto (`Access-Control-Allow-Origin: *`) [DBG, REPO].
- Fuentes: `woff2` dentro del paquete; hojas de estilo remotas (Google Fonts) bloqueadas; sin ttf [THEME, previo].
- Límites de paquete: 1 GB zip, 2 GB descomprimido, 10.000 archivos; 20 MB de páginas y código; rutas relativas ≤200 chars [PUB, previo]. Zips de más de 5 MB suben por partes [PUB].
- Screenshots: ver sección 8.
- Tipos de archivo permitidos: no leído (sin lista completa).

## 8. Publicación [PUB]

1. Cargar la carpeta y comprobar ambos temas.
2. "Submit for review" (desde "Loaded folders"), con changelog ≤1.000 chars. Deska comprime y valida; deska.dev vuelve a validar.
3. Screenshots obligatorios en `screenshots/`: 1-5 imágenes PNG/JPEG/WebP, ≤2 MB cada una, 320-4.096 px por lado, orden numérico por nombre; cuentan para el límite de zip.
4. Todas las versiones pasan revisión de Deska. Siempre se revisan las que muestran otros sitios, mantienen sesión en ellos, usan Sign in with Deska o trabajan con el agente de una tarea (y las que declaran `rooms`, [ROOMS]).
5. Estados: Waiting for review, Published, Declined (con nota), Replaced by a newer version, Removed by Deska. Máx 5 versiones en espera por cuenta.
6. Inmutabilidad: una versión enviada no cambia; subir `version`; un número se gasta aunque se rechace. Actualizar con "Update…" en "Your panels" y el mismo `id` [TUT].
7. Cuotas: 10 envíos/min; 10/día hasta publicar y luego 50; 20 listados por cuenta; 3 GB de zips sin publicar; 100 versiones por panel.

## 9. Sign in con Deska y agentes

Sign in [SIGN]: permiso `account` + objeto `account` (se exigen mutuamente), `network` con al menos un host, `sdk` 4. Deska muestra su propia hoja (con enlace a `account.privacy`) y casillas opcionales por campo. Si el usuario cancela: `declined`, sin nuevo prompt hasta reentrar. Un panel con sign in no puede usar `agent`.

Agentes / MCP [MCP, AG]:
- `agent` + `sdk` 8; hasta 16 acciones; esquemas con restricciones (strings con `maxLength` 1-4.000, arrays con `maxItems` 1-100, 32 propiedades, 4 niveles; sin `$ref`, `oneOf`, `pattern`, `minLength`).
- `read`: la respuesta debe cumplir `output`; `write`: responde `{ ok, revision?, error? }`.
- Responder con `deska.agent.respond` en 30 s; solo la copia que recibió la llamada, una vez.
- Incompatible con `network`, `embeds`, `signedInEmbeds`, `account`, `open-url`; permite storage, files, clipboard-write, notify, rooms y sync.
- Una vez declarado `agent` en un id, versiones posteriores no pueden añadir esos cinco; Dex solo usa acciones `write`.
- Límites: 64 herramientas por sesión, 20 acciones recientes por panel, 2 páginas ocultas a la vez.
- Plantilla: Desk Checklist (`add_item` write, `read_items` read) [EJ].

## 10. Limitaciones conocidas y preguntas abiertas

- `sync`: ¿permiso o API? No confirmado.
- Permisos `notify`/`open-url`/`clipboard-write`: momento de solicitud no leído.
- Campos `color`, `signedInEmbeds`, `goesWith`: tipo/sdk no re-leídos.
- Lista de tipos de archivo permitidos y CSP exacta: no leídas.
- Bug: embeds con sesión en desktop 1.33.0-1.35.1 (franja delgada); Google bloquea login en embed con Deska < 2.10.0 [DBG].
- La herramienta preview no aplica guardia de página ni foco y su SDK puede ser viejo [DBG].
- Sin ventas ni pagos para creadores aún [STORE].

Contradicciones detectadas:
1. `agent` requiere `sdk` 8 según MCP, no 4 como en el dato previo.
2. Existe el permiso `rooms` (sdk 8) que no estaba en la lista previa.
3. Límite de llamadas: 20/s en media con ráfagas de 40 (ERR), frente a "20/s por frame" fijo.
4. `storage`: 32 MB por valor solo con sdk 7+; antes 64 KB por llamada (ERR).
5. EJ dice 14 ejemplos; REPO dice 22 paneles.
6. `sync`: sigue sin aclararse (la página de rooms no tiene API llamada sync; la sincronización va por `rooms.doc.*`).

## 11. Fuentes

Leídas: https://deska.dev/docs/panel-errors, https://deska.dev/docs/panel-extras, https://deska.dev/docs/panel-sign-in, https://deska.dev/docs/panel-mcp, https://deska.dev/docs/panel-theming, https://deska.dev/docs/panel-rooms, https://deska.dev/docs/tutorial-first-panel, https://deska.dev/docs/panel-examples, https://deska.dev/docs/panel-publishing, https://deska.dev/docs/panel-debugging, https://deska.dev/docs/agents, https://deska.dev/docs/store, https://github.com/0xPasho/deska-panels-examples

No leídas en esta pasada (datos **[previo]**): páginas de manifiesto, SDK y sandbox/CSP de deska.dev.
