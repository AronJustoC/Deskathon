# Pilar del proyecto: Agentes para todos

Fecha: 2026-12-10. Base: `plataforma-deska/analisis-paneles-ejemplo.md` (ANA), `plataforma-deska/deska-paneles.md` (PAN), `reglas-concurso/informacion-elemental.md` (INF), `propuestas/propuestas-paneles-ecommerce.md` (PROP), `adr/0001-foros-vs-reels.md` (REELS), `adr/0002-escultura-3d.md` (3D).

## 1. Pilar

> "Agentes para todos. Construye en tres días un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan un trabajo completo por ella, no solo que le respondan. No queremos otro chat. Queremos que alguien le pida algo a tu producto y reciba el resultado terminado: un video editado, un viaje planeado, una tienda armada. Detrás puede haber varios agentes coordinándose, herramientas, archivos o APIs. Lo que importa es que funcione para alguien que no programa. Ideas para arrancar: un editor de video que te devuelve el clip cortado y con subtítulos; un equipo de agentes que investiga, compara y decide por ti; de una idea a un post o un podcast terminado; tu negocio armado en una tarde."

**Regla de decisión:** toda idea o función se evalúa con: **¿entrega un resultado terminado a alguien que no programa?** Si no, se descarta o se rediseña.

Por qué: resultado de punta a punta (30), agentes que actúan (25) y para el consumidor (20) suman 75 de 100 puntos [INF].

## 2. Qué es un "resultado terminado"

Archivos que la persona usa sin editarlos, sin terminal y sin pedir nada más al agente.

| Ejemplo | Pedido | Resultado | Criterio de aceptación verificable |
|---|---|---|---|
| Reels | "Saca 3 reels de este video de 10 min" | 3 MP4 de 1080x1920 con subtítulos quemados y una ficha `.md` con título y hashtags | `ffprobe` da 1080x1920 y una duración de 15 a 60 s por clip; los subtítulos se ven en el fotograma; la ficha se guarda con un clic |
| Tienda | "Arma mi catálogo con estas 6 fotos y precios" | CSV importable con título, descripción, precio, talla y variantes, más un kit de mensajes de WhatsApp | El CSV se importa sin errores en una plataforma (Tiendanube o Shopify, por decidir); hay una fila por producto y ningún campo obligatorio vacío |
| Decisión | "¿Qué laptop compro por menos de 800 USD para diseño?" | Informe con 3 opciones, una tabla comparativa, un ganador justificado y la fuente de cada dato | Cada fila tiene un enlace de fuente; el ganador cumple el presupuesto; hay una recomendación única, no una lista |

Copiar texto a otro programa para terminar no cuenta; exportar un archivo listo para subir sí.

## 3. Lección de los paneles existentes

Clasificación con el criterio del pilar, sobre la tabla de Sonnet [ANA]:

| Panel | Qué hace | ¿Agente? | Clase según el pilar |
|---|---|---|---|
| Theme Inspector | Muestra tokens y contraste | No | **Solo muestra** |
| Nivo | Incrusta un sitio de música (`embeds`) | No | **Solo muestra** |
| Spotify Control | Control remoto de Spotify (relé externo) | No | **Herramienta manual** |
| Chess | Juego contra bot o en línea | No | **Juega** |
| Pizarra | Lienzo y Mermaid; la persona dibuja | No | **Herramienta manual** |
| Editor Excel | Edita .xlsx; acciones `estado` (read) y `usar_cinta` (write) | Sí | **Entrega trabajo parcial**: el agente edita la hoja, pero el pedido no termina en un archivo final |
| Notebook Viewer (fuera de la captura) | Visor de Jupyter con 7 acciones tipadas | Sí | **Entrega trabajo parcial** |

**Qué hacen bien:** son paquetes autocontenidos (sin CDN), usan tokens `--deska-*`, guardan estado en `deska.storage` y piden pocos permisos.

**Qué falta:** ninguno cumple el pilar. Cinco de seis no tienen agente, y en los que sí lo tienen la persona sigue haciendo el trabajo. **Ese hueco es nuestra oportunidad de originalidad (15 puntos).**

## 4. Cómo se construyen

**Patrón base [ANA, PAN]:** una carpeta con `panel.json`, `index.html` (carga `/__deska/sdk.js` y luego `app.js` como módulo ES), `app.css` e `icon.svg`. Primero `await deska.ready()`; estado en `deska.storage`, estilo con `--deska-*`, exportación con `deska.files.save` desde un clic. Sin build ni servidor, como los 22 ejemplos.

**Patrón con agente [PAN §9, REELS §3]:**
1. El panel arma el pedido y llama a `deska.agent.offer({ text })`; la persona pulsa "Send to task".
2. El agente trabaja fuera del panel, en la máquina de la persona, con sus herramientas (ffmpeg, whisper, Blender, la web).
3. El agente reporta con acciones `write` (`set_status`, `add_*`, `finish_job`); el panel las valida, guarda y responde en menos de 30 s.
4. El panel muestra el progreso (también en Extras), la persona aprueba y exporta.

**Restricciones duras:** `agent` excluye `network`, `embeds`, `account` y `open-url` para siempre en ese id. Sin wasm ni scripts remotos. Strings de acción ≤4.000 caracteres. Del agente al panel solo llegan imágenes por ruta [REELS, 3D].

**Cuándo conviene un build:** con librerías pesadas empaquetadas (Markdown, KaTeX, resaltado), como Notebook Viewer (Vite + Preact + TypeScript). Cuesta un `dist/` y validar la CSP aparte.

**Stack recomendado:** JS puro con módulos ES y sin build, `sdk` 8, `permissions: ["agent","notify","clipboard-write"]`, sin `network` y solo acciones `write` (Dex no usa `read`). Razones: el trabajo pesado lo hace el agente, así que el panel solo pinta formularios y tarjetas, y sin build no hay paso que falle el sábado a las 11:00. Preact/Vite entra solo si hace falta renderizar Markdown o la interfaz crece mucho.

## 5. Ideas candidatas

| # | Idea | Resultado terminado | Agentes | Entra y sale por `deska.files` | Restricción principal | Estado |
|---|---|---|---|---|---|---|
| 1 | **Recorte** (reels desde un video largo) | 1 a 5 reels MP4 9:16 con subtítulos y una ficha de publicación `.md` | Transcriptor (whisper-cli), selector de momentos, editor (ffmpeg), redactor de la ficha | Entran: nada, porque el video se pasa por ruta. Salen: miniaturas PNG (`files.put`) y la ficha `.md` (`files.save`). Los MP4 quedan en `reels/` | Necesita `ffmpeg` y `whisper-cli` en la máquina; el render es lento; falta probar que una acción `write` acepte imágenes | **Decidido** frente a foros [REELS]. Falta compararlo con Vitrina |
| 2 | **Vitrina** + Mostrador (tienda armada en una tarde) | CSV de catálogo importable y un kit de mensajes de WhatsApp | Redactor de fichas (lee las fotos), normalizador de variantes y precios, redactor de mensajes | Entran: hasta 6 fotos por `offer`. Salen: CSV y `.md` (`files.save`) | Falta verificar que `<input type="file">` alimente `offer`; riesgo de atributos inventados; el formato CSV no está elegido | **Recomendado** dentro de ecommerce [PROP]. No decidido frente a Recorte |
| 3 | **Equipo que investiga y decide** | Informe con un ganador, una tabla comparativa y fuentes | Investigador (web), comparador, crítico que verifica fuentes, decisor | Entra: el pedido como texto. Sale: el informe `.md` (`files.save`) | El panel no tiene red; la búsqueda depende de las herramientas del agente. Riesgo alto de "parece un chat" | **No decidido**; no hay documento previo |

Pedestal (3D con Blender) queda como complemento de Vitrina [3D].

**Orden:** Recorte primero: es el resultado más visible en 2 minutos de video y muestra varios agentes con herramientas reales. Vitrina es el plan B porque no pide instalar nada. La idea 3 solo avanza si su salida es una decisión ejecutada (carrito o reserva listos), no un informe.

## 6. Criterios de revisión del pilar

1. ¿Cuál es el archivo final que recibe la persona, y cómo se verifica que está terminado?
2. ¿Lo usa alguien que no programa sin abrir una terminal ni editar nada?
3. ¿Qué decide y qué ejecuta cada agente? Si nadie decide, es una macro.
4. ¿Por dónde viaja cada dato (texto en una acción, imagen por ruta, `files`), sin `network` ni wasm?
5. ¿Qué tiene que tener instalado la persona, y lo declara el README?
6. ¿Se entiende en un video de 2 minutos?
7. ¿En qué se diferencia de pedírselo a un chat?

## 7. Preguntas abiertas

1. ¿Recorte o Vitrina como producto final? Depende de la prueba del jueves: imágenes en una acción `write` y `<input type="file">` hacia `offer`.
2. ¿La demo corre con una CLI ya autenticada (Claude Code) o con tokens de Deska Harness?

## 8. Fuentes

Locales:
- /home/aron/2027/Deskathon/docs/plataforma-deska/analisis-paneles-ejemplo.md
- /home/aron/2027/Deskathon/docs/plataforma-deska/deska-paneles.md
- /home/aron/2027/Deskathon/docs/reglas-concurso/informacion-elemental.md
- /home/aron/2027/Deskathon/docs/propuestas/propuestas-paneles-ecommerce.md
- /home/aron/2027/Deskathon/docs/adr/0001-foros-vs-reels.md
- /home/aron/2027/Deskathon/docs/adr/0002-escultura-3d.md

URLs:
- https://deskathon.deska.dev/
- https://deska.dev/docs/panel-mcp
- https://deska.dev/docs/panel-sandbox
- https://deska.dev/docs/panel-manifest
- https://deska.dev/docs/panel-sdk
- https://deska.dev/docs/tutorial-first-panel
- https://github.com/0xPasho/deska-panels-examples
- https://github.com/135Andres/jupyter-deska-panel
- https://github.com/ReLichtyy/deska-panel-chess
- https://github.com/hopsiedev/deska-spotify
- https://deska.dev/api/community/panels/editor-excel
