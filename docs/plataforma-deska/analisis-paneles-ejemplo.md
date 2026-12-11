# Análisis de paneles de ejemplo de Deska

Fecha: 2026-12-10. Todo leído en modo solo lectura (clones y paquetes descargados en un directorio del scratchpad, sin ejecutar nada).

## Resumen (6 líneas)

1. Un panel es una carpeta de archivos web con `panel.json` en la raíz; el SDK se carga con `<script src="/__deska/sdk.js">` y expone `window.deska`. No hay build ni servidor en los 22 ejemplos.
2. Los 22 ejemplos usan HTML/CSS/JS puro con módulos ES nativos (`<script type="module">`), cero librerías de terceros (0 imports de npm) y 590 a 1.320 líneas cada uno.
3. Patrón común: `await deska.ready()`, tokens de tema `--deska-*` en CSS, estado en `deska.storage` (`localStorage`/`indexedDB` no funcionan en el sandbox), y pausar timers con `deska.on('visibility')`.
4. Los permisos son mínimos: 11 de 22 no piden ninguno, el resto `clipboard-write`, `open-url` o `notify`. Ningún ejemplo usa `agent`, `embeds`, `sync` ni `account`; esos campos solo aparecen en paneles del Marketplace (SDK 3 a 5).
5. Diferencias: los paneles de terceros salen del patrón mínimo. Editor Excel escribe su propio lector/escritor .xlsx (sin SheetJS), Pizarra su propio compilador Mermaid, Nivo embebe un sitio con `deska.embed`, Chess y Spotify añaden un backend en Cloudflare Workers, y Notebook Viewer es el único con build (Vite + Preact).
6. No encontré ningún panel que use React/Vue/Svelte/Three.js; las librerías grandes (KaTeX, markdown-it, highlight.js) solo aparecen en Notebook Viewer, empaquetadas con Vite.

## Tabla de paneles del repo `0xPasho/deska-panels-examples`

Todos: autor Pasho, licencia MIT (archivo `LICENSE` del repo), sdk 1, sin `agent`, `embeds`, `sync` ni `account`, JS puro sin build y sin librerías externas. Cada uno tiene `README.md` propio que explica el código, pero no hay pasos de creación por panel; los pasos están en `docs/build-your-first-panel.md`. Archivos y líneas (JS+HTML+CSS+JSON) medidos en el clon. Todos los paneles nuevos usan `scope: workspace` salvo los marcados (global + extras).

| Panel | Permisos / network | Archivos / líneas | Qué enseña / problema que resuelve |
| --- | --- | --- | --- |
| team-clocks | ninguno / ninguno | 6 / 590 | Hora local de compañeros y ciudades y si es buen momento para escribirles |
| sdk-playground | notify, open-url, clipboard-write / ninguno; extras con vista propia | 11 / 1.103 | Probar cada llamada del SDK y ver cada código de error |
| theme-inspector | clipboard-write / ninguno | 7 / 844 | Ver los tokens de tema en vivo y chequear contraste (publicado en Marketplace, 11 KB) |
| service-status | notify, open-url / 7 hosts de status pages; extras | 7 / 908 | Estado de servicios (Claude, OpenAI, GitHub, etc.) con aviso solo si cambia |
| hn-front-page | open-url / hacker-news.firebaseio.com | 6 / 686 | Portada de Hacker News con manejo de timeouts y offline |
| repo-pulse | notify, open-url / api.github.com, avatars.githubusercontent.com | 7 / 1.028 | Actividad de un repo respetando el rate limit (ETags, backoff) |
| weather-now | open-url / 2 hosts open-meteo | 7 / 1.278 | Clima actual con búsqueda de ciudad y caché offline |
| on-this-day | open-url / 8 hosts de Wikipedia/Wikimedia | 8 / 1.028 | Efemérides del día traducidas por idioma |
| prompt-shelf | clipboard-write / ninguno | 7 / 1.196 | Biblioteca de prompts con placeholders, copiables al portapapeles |
| habit-streaks | ninguno / ninguno | 8 / 1.322 | Rachas de hábitos; storage como mini base de datos con migraciones |
| ship-countdown | notify / ninguno; extras con vista propia | 10 / 1.165 | Cuenta atrás hacia un lanzamiento, visible en la fila Extras |
| net-radio | open-url / 7 hosts SomaFM; global + extras | 7 / 992 | Radio por internet (audio desde hosts declarados) |
| noise-machine | ninguno / ninguno; global + extras | 7 / 1.140 | Ruido de fondo con Web Audio, sin red |
| window-view | open-url / upload.wikimedia.org | 7 / 665 | Video de ambiente (vista desde ventana) con pausa por visibilidad |
| daily-standup | clipboard-write / ninguno | 8 / 788 | Notas de standup diarias exportadas como Markdown |
| regex-tester | ninguno / ninguno | 8 / 954 | Probar expresiones regulares sin bloquear la UI |
| json-tools | clipboard-write / ninguno | 8 / 1.077 | Formatear y comparar JSON con errores en línea y columna |
| contrast-checker | ninguno / ninguno | 8 / 825 | Contraste de color WCAG con Pass/Fail en texto |
| cron-explainer | ninguno / ninguno | 8 / 922 | Explicar expresiones cron y próximas ejecuciones |
| unix-time | clipboard-write / ninguno | 8 / 910 | Convertir timestamps Unix y zonas horarias |
| breathing-timer | ninguno / ninguno; global + extras | 8 / 859 | Temporizador de respiración con `prefers-reduced-motion` |
| sample-data | clipboard-write / ninguno | 8 / 806 | Generar datos de prueba con semilla, bajo el límite de 64 KB |
| starter (plantilla) | ninguno / ninguno | 5 / 130 | Reloj mínimo de una zona horaria; base del tutorial |

Notas: `panel.json` del repo usa `contributes.panel` (`entry`, `scope`, `size`) y opcionalmente `contributes.extras` (`title`, `view`). Los ejemplos de 8 archivos suelen ser `index.html`, `app.js`, `app.css`, `icon.svg`, `README.md`, `panel.json` más módulos (`kit.js`, y un módulo de lógica pura como `cron.js`, `regex.js`, `color.js`).

## Tabla de paneles del Marketplace (de la captura)

Datos de `https://deska.dev/api/community/panels/<id>` (metadatos) y del paquete descargado `.../versions/<v>/package` (código). Solo Spotify, Chess y Notebook Viewer tienen repo en GitHub; Pizarra, Editor Excel y Nivo se leyeron del paquete publicado.

| Panel | Autor | Fuente | Licencia | SDK y campos | Stack | Tamaño | Qué resuelve |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pizarra 1.2.0 (Productividad) | `panel.json` dice Pasho; el Marketplace lo muestra bajo el creador "rih" (Rilo) | Paquete publicado; sin repo propio encontrado (no verificado si existe uno). Parte del contenido coincide con el ejemplo del repo oficial | Sin archivo de licencia; fuente Excalifont bajo SIL OFL 1.1 (`fonts/PROVENANCE.md`) | sdk 1; permissions `clipboard-write`; network vacío; sin extras | JS puro con módulos ES, sin build, sin framework; canvas propio; fuente Excalifont incluida (7 woff2); compilador Mermaid propio (subconjunto) | 46 archivos, 5.599 líneas JS/HTML/CSS, paquete 518 KB | Pizarra y diagramas rápidos (pluma, formas, Mermaid, JSON) guardados automáticamente |
| Spotify Control 1.0.6 (Media) | hopsiedev | https://github.com/hopsiedev/deska-spotify | No encontré archivo LICENSE (no verificado) | sdk 5; `clipboard-write`; network: un Worker de Cloudflare; extras con 3 tamaños | Panel en JS puro (`panel/`), más companion Node y PowerShell, relé en Cloudflare Workers con Durable Objects | 28 archivos, ~1.020 líneas en el panel/companion/relé según el conteo del repo | Controlar Spotify de escritorio (solo Windows) desde Deska |
| Nivo 0.2.0 (Media) | Nivo (Galavic) | Paquete publicado, sin repo (no verificado) | No declarada | sdk 3; permissions `open-url`; **`embeds: ["trynivo.lat"]`**, `signedInEmbeds`; extras con `keepAlive` | JS puro; usa `deska.embed.show/move/hide` para mostrar el sitio externo en una vista nativa | 9 archivos, 432 líneas; README de 69 líneas | Escuchar música Nivo sin salir del canvas |
| Chess 1.5.0 (Rilo / Joshua) | "Joshua · basado en Pasho"; creador del listado "rih" | https://github.com/ReLichtyy/deska-panel-chess (variante local de Pasho 1.0.0 en el repo oficial) | Sin LICENSE propio; el fork del repo de ejemplos hereda MIT (no verificado en el repo del panel) | sdk 4; permissions **`account`**; network: Worker de Cloudflare; bloque `account` con `profiles`, `profilesKey` (JWK EC P-256), `privacy` y `events` | JS puro, módulos ES, canvas; motor alfa-beta propio (sin Stockfish: `worker-src 'none'` y sin WASM) | Paquete 23 archivos, 6.907 líneas JS/HTML/CSS; el repo clonado 9 archivos y 2.712 líneas | Jugar ajedrez contra bot o en línea con salas privadas y retos |
| Editor Excel 1.0.0 (crazjath / Cesar Cruz) | Cesar Cruz | Paquete publicado; sin repo encontrado (no verificado) | No declarada | sdk 4; permissions `agent`; bloque `agent.actions` con `estado` (read) y `usar_cinta` (write) | JS puro, sin dependencias: lector/escritor .xlsx propio con `DecompressionStream`/`CompressionStream`, parcheando el XML original para conservar estilos | 14 archivos, 4.402 líneas (`app.js` 112 KB, `xlsx.js` 91 KB); paquete 215 KB | Editar .xlsx y .csv con formato y fórmulas y guardar sin perder estilos |
| Theme Inspector 1.0.0 (pasho) | Pasho | Ejemplo del repo oficial; paquete publicado de 11 KB | MIT | sdk 1; `clipboard-write` | JS puro, sin build | 7 archivos, 844 líneas | Ver tokens de tema, valores y contraste en vivo |

Extra: encontré `https://github.com/135Andres/jupyter-deska-panel` (Notebook Viewer 0.6.0, MIT), útil como contraste. sdk 4, permisos `agent` y `clipboard-write`, `agent.actions` con 7 acciones tipadas (JSON Schema), stack con build: Vite 8 + Preact 11 + TypeScript, dependencias `markdown-it`, `highlight.js`, `katex`, `dompurify`, `ansi_up`; 158 archivos y ~8,5 mil líneas de código, con tests Vitest y Playwright (`panel.json` en `panel/` y copiado a `dist/` por un plugin de Vite). No se declara `embeds` ni `sync`.

### Campos que NO vi en ningún panel leído
- `sync`: no apareció en ningún `panel.json` ni en los metadatos de la API. No verificado qué hace o cuándo se usa; lo documenta https://deska.dev/docs/panel-manifest (no leído).
- `embeds`: solo Nivo. `account`: solo Chess. `agent`: Editor Excel y Notebook Viewer.

## Stack más usado y por qué (observado)

- JS puro con módulos ES: 22 de 22 ejemplos, y 4 de 5 paneles del Marketplace que pude abrir (Pizarra, Excel, Nivo, Chess). Spotify también (el panel). El único con framework (Preact) y build (Vite) es Notebook Viewer, que lo necesita por su peso (render de Markdown, KaTeX y resaltado).
- Razón observada, no supuesta: el README del repo declara "No build step, no server, no framework" y la guía (`docs/build-your-first-panel.md`) dice que un panel es una carpeta de archivos web. Además la política del sandbox bloquea scripts remotos, workers y WASM, así que cada librería tiene que ir empaquetada dentro del panel (límites de paquete en el manifest, no leídos al detalle).
- Editor Excel y Chess muestran la consecuencia: en lugar de SheetJS o Stockfish escribieron versiones mínimas propias (zip con `CompressionStream`, motor alfa-beta).

## Cómo se crea un panel en la práctica (según los repos)

1. Copiar `starter/` (5 archivos) o el ejemplo más cercano y cambiar `id` (3 a 40 caracteres minúsculas, dígitos y guiones), `name` y `author` en `panel.json`.
2. En `index.html` cargar el SDK primero, `<script src="/__deska/sdk.js"></script>`, luego `app.js` como módulo.
3. En `app.js`: `const init = await deska.ready()` (tema, permisos, `init.locale`), leer estado con `deska.storage.get`, pintar, guardar con `deska.storage.set` tratando `storage_full` y `rate_limited`, y usar `deska.setTitle` para la línea bajo el nombre.
4. Estilo con tokens `--deska-*` (el SDK los escribe en `<html>`); pausar timers y animaciones con `deska.on('visibility')`.
5. Declarar en `panel.json` solo lo usado: `permissions` (`clipboard-write`, `open-url`, `notify`) y `network` (hosts https con CORS `*`). Opcional `contributes.extras` para la fila de Extras.
6. Previsualizar con `npm run preview -- panels/<nombre>` (servidor local con la misma CSP del sandbox), validar con `npm run validate` y `npm run check`, y cargar la carpeta en Deska: Panel Library, Build a panel, Load a folder (atajo Cmd/Ctrl+Shift+E).
7. Para publicar se aplica en Deska (https://deska.dev/docs/panel-publishing, no leído); el Marketplace sirve cada versión con `sha256` y `sizeBytes`.
8. Paneles avanzados añaden: `agent.actions` con JSON Schema y `deska.agent.respond` (Editor Excel, Notebook Viewer); `deska.embed.*` (Nivo); `account` con claves JWK (Chess); un backend externo en Workers (Chess, Spotify). Cada panel de ejemplo tiene README propio, pero los pasos de creación solo están en el tutorial y en los docs de deska.dev.

## Riesgos y límites que noté

- **Un panel no puede abrir sockets ni servidores locales.** Spotify lo resuelve con un relé externo en Cloudflare + un instalador PowerShell que se ejecuta en el PC del usuario (`install.ps1`, inicio automático, metadatos de reproducción pasan por un servidor de terceros). El propio historial de versiones muestra una revisión de seguridad que forzó fijar la versión y verificar SHA-256; es el patrón de mayor riesgo para el usuario. Solo Windows en su descripción.
- **Límites duros del sandbox, según el README del repo:** 256 KB de `deska.storage` por paquete, 64 KB de portapapeles, sin `localStorage`/`indexedDB`/cookies, sin workers, sin WASM, sin scripts remotos, sin popups ni `alert()`, sin secretos (no hay dónde guardar un token). Por eso Chess y Excel implementan motores a mano.
- **Hosts de red:** solo https declarados y APIs con `Access-Control-Allow-Origin: *`. Cada host nuevo hay que declararlo (On This Day declara 8, Net Radio 7).
- **Compatibilidad entre versiones del SDK:** los ejemplos son sdk 1; los paneles de terceros usan sdk 3 a 5 (`embeds`, `agent`, `account`, `keepAlive`). No encontré en los repos una tabla de qué versión de Deska trae cada sdk (el README de Nivo exige "Deska con SDK 3").
- **Paneles pesados:** Chess pesa 983 KB (casi todo capturas), Pizarra 518 KB, Editor Excel 215 KB con un `app.js` de 112 KB y un `xlsx.js` de 91 KB hechos a mano, difíciles de mantener. Notebook Viewer necesita Vite y dependencias grandes (KaTeX, highlight.js, markdown-it) y un `csp-lint` propio.
- **innerHTML:** los ejemplos lo usan solo con SVG o plantillas propias (ver `team-clocks`, `weather-now`); `regex-tester` declara que usa nodos DOM para texto del usuario. `habit-streaks/app.js` línea 236 tiene `node.innerHTML = v` para una clave `html`; revisé que el origen es código del panel, no entrada del usuario solo por lectura rápida (no verificado a fondo).
- **Licencias:** solo el repo oficial (MIT) y Notebook Viewer (MIT) la declaran claramente. Pizarra, Excel, Nivo y Spotify no traen LICENSE visible, así que no es seguro reutilizar su código directamente.
- **Atribución ambigua:** Pizarra lleva `author: Pasho` en `panel.json` pero el Marketplace lo muestra bajo el creador "rih"; Chess dice "basado en Pasho" bajo el mismo creador. Conviene no asumir autoría a partir de la captura.
- **Datos de usuario en terceros:** Chess envía eventos y perfiles a un Worker externo; Nivo carga un sitio externo en un embed con sesión (`signedInEmbeds`). Ambos exigen declarar política de privacidad o aprobación de embeds.

## Fuentes

Leídas:
- https://github.com/0xPasho/deska-panels-examples (README, starter/, 22 `panel.json`, `docs/build-your-first-panel.md` hasta el paso 3, package.json, LICENSE, README de `team-clocks`, grep de uso de API en todos los `.js`)
- https://github.com/hopsiedev/deska-spotify (README, `panel/panel.json`, estructura de carpetas)
- https://github.com/ReLichtyy/deska-panel-chess (README, `panel.json`, estructura)
- https://github.com/135Andres/jupyter-deska-panel (`panel.json`, `package.json`, `vite.config`, estructura)
- https://deska.dev/panels (lista; solo cabecera leída) y `https://deska.dev/api/community/panels/{pizarra,spotify-desktop-control,chess,nivo-player,editor-excel,theme-inspector}` (metadatos)
- Paquetes: `https://deska.dev/api/community/panels/pizarra/versions/1.2.0/package`, `.../editor-excel/versions/1.0.0/package`, `.../nivo-player/versions/0.2.0/package`, `.../chess/versions/1.5.0/package`

No verificado (no leído):
- https://deska.dev/docs/panel-sdk, https://deska.dev/docs/panel-manifest, https://deska.dev/docs/panel-sandbox, https://deska.dev/docs/panel-publishing, https://deska.dev/docs/build-panels y https://deska.dev/docs/tutorial-first-panel (solo citados por el README del repo).
- Campo `sync` y semántica exacta de `embeds`, `account` y `agent` en el manifest.
- Existencia de repos para Pizarra, Editor Excel y Nivo; licencia de Spotify, Chess y Nivo.
- Código completo de cada uno de los 22 `index.html`/`app.js`: leí starter y team-clocks completos; del resto, `panel.json`, imports, uso de API (grep), tamaños y README de team-clocks; el contenido de los demás README no lo leí.
- El conteo de 1.023 líneas de Spotify es del panel/companion según un conteo parcial de archivos JS/HTML/JSON; no incluye todo el relé.
