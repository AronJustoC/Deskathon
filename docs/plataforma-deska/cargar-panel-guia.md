# Cargar un panel en Deska: requisitos y guía

Fuente: pantalla "Build a panel" de Deska y las páginas de deska.dev que enlaza. Verificado el 10 de diciembre de 2026 con la app 2.11.0.

## Dónde está cada cosa en la app

- **Marketplace → Yours → My panels → Create a panel** (botón al final de la página).
- En **Build a panel** hay tres pasos: *Make it* (carpeta con `panel.json` y la página), *Try it* (cargar la carpeta; se recarga al guardar), *Share it* (enviar a revisión).
- **Start → Load a folder**: Deska revisa la carpeta y la sirve con solo lo que pide `panel.json`.
- **Start → A page on localhost**: alternativa para un servidor de desarrollo, por ejemplo `http://localhost:5173`.
- Los problemas de la carpeta aparecen en **What to fix**. Las carpetas cargadas quedan en **Loaded folders** como *Ready* o con errores.

## Requisitos para que la carpeta cargue

| Requisito | Detalle |
|---|---|
| `panel.json` en la raíz | Obligatorio. |
| Página que nombra `contributes.panel.entry` | Obligatorio. Debe ser `.html` y existir en la carpeta. |
| Campos obligatorios | `schema` (1), `id`, `name`, `version`, `description`, `author`, `contributes.panel`. |
| `sdk` | Opcional; por defecto 1. Versiones: 2 embeds, 3 keepAlive, 4 account y agent, 5 sizes, 6 manejadores de archivos. |
| `icon` | Opcional. Si se declara, debe existir. |
| Campos desconocidos | Rechazan el paquete (un typo como `permission` falla). |
| Permisos | Solo `notify`, `open-url`, `clipboard-write`, `account`, `agent` (y `rooms`, `sync` según la documentación del SDK). |
| `id` | 3-40 caracteres en minúsculas, dígitos y guiones. No empezar con `dev-` ni `deska-` (al enviar). |
| `version` | Semver de tres números, p. ej. `0.1.0`. |
| Tipos de archivo | `html`, `js`, `mjs`, `css`, `json`, `svg`, `png`, `jpg`, `webp`, `gif`, `woff2`, `md`, `txt`, audio y video comunes. Se rechazan `wasm` y `ttf`. |
| Rutas | Relativas, sin `..`, sin barras invertidas, nada bajo `__deska/`. Distinguen mayúsculas. |
| Tamaño | Carpetas con 5.000 archivos o más se rechazan al cargarse; el paquete admite 10.000 como máximo. |
| Versión de Deska | Paneles de la comunidad: Deska 1.26.0 o posterior. |

## SDK

Ruta exacta: `/__deska/sdk.js`. Se carga como script clásico (sin `type="module"`) **antes** del código que usa `window.deska`:

```html
<script src="/__deska/sdk.js"></script>
<script src="app.js"></script>
```

## Mensajes de error comunes

- `Unknown field "…".` → quitar o renombrar el campo.
- `"version" must be a semver version such as 1.0.0.` → usar tres números.
- `"contributes.panel.entry" must point at an .html page.` → apuntar a un `.html`.
- `… is named in panel.json but is not in the package.` → añadir el archivo o corregir la ruta.
- `Unknown permission "…".` → revisar la ortografía.
- `This package needs a newer Deska.` → ajustar `schema`/`sdk` o actualizar Deska.
- En ejecución: `deska is not defined` (el script del SDK va después de tu código); `ready() never resolves` (la página no corre dentro de Deska o la ruta del SDK está mal); `Failed to fetch` (host fuera de `network`, no https, o sin CORS).

## Depuración

- La documentación sugiere `console.warn(err.code)` en cada `catch`.
- No encontré cómo abrir la consola de un panel cargado con *Load a folder*. Hay que comprobarlo en la app.

## Enlaces

- Build a panel: https://deska.dev/docs/build-panels
- Tutorial del primer panel: https://deska.dev/docs/tutorial-first-panel
- Manifiesto (`panel.json`): https://deska.dev/docs/panel-manifest
- Depuración: https://deska.dev/docs/panel-debugging
- Ejemplos: https://deska.dev/docs/panel-examples
- Guía de publicación: https://deska.dev/docs/panel-publishing
- Repositorio de ejemplos (MIT): https://github.com/0xPasho/deska-panels-examples
- Panel de ejemplo más simple del repo (sin permisos ni red): https://github.com/0xPasho/deska-panels-examples/tree/main/panels/team-clocks

## Estado del panel de prueba

`docs/plataforma-deska/ejemplo-panel-minimo/` cumple la lista: tiene `panel.json` (schema 1, id válido, version semver, sdk 3, `contributes.panel.entry` = `index.html`), `index.html`, `app.js`, `app.css` e `icon.svg`. Todos los archivos referenciados existen. No ha sido probado en la app todavía.

## Discrepancias en la documentación

- `sdk`: el ejemplo de MCP dice 8, pero la referencia de `panel.json` llega a 6 (ver `docs/plataforma-deska/deska-paneles.md`).
- `icon`: la guía lo incluye en el ejemplo; la tabla lo marca como opcional.
- Carpetas: una página dice 5.000 archivos al cargar; otra dice 10.000 como límite del paquete.
