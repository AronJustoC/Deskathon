# Tutorial: crea tu primer panel (resumen completo)

Fuente: https://deska.dev/es/docs/tutorial-first-panel (leída el 10 de diciembre de 2026). Duración indicada por Deska: unos 15 minutos. Todas las secciones son públicas.

Este documento reproduce los pasos y el código del tutorial, con notas propias marcadas como **Nota del proyecto**.

## Requisitos previos

- Deska 1.26.0 o posterior, y un editor de texto.
- Para la vista previa opcional: Node 20 o posterior.
- El panel del tutorial es un reloj que recuerda una zona horaria. No hay paso de compilación.
- Repositorio de referencia: carpeta `starter/` en https://github.com/0xPasho/deska-panels-examples

## Paso 1. Crear la carpeta y `panel.json`

Estructura:

```
my-first-panel/
  panel.json
  index.html
  app.css
  app.js
  icon.svg
```

`panel.json`:

```json
{
  "schema": 1,
  "id": "my-first-panel",
  "name": "My First Panel",
  "version": "0.1.0",
  "description": "A small clock that remembers one time zone.",
  "author": "Your name",
  "icon": "icon.svg",
  "category": "other",
  "permissions": [],
  "network": [],
  "sdk": 1,
  "contributes": {
    "panel": { "entry": "index.html", "scope": "workspace", "size": { "width": 300, "height": 200 } }
  }
}
```

Advertencias del tutorial:
- `id`: de 3 a 40 caracteres, solo minúsculas, dígitos y guiones. El primer envío lo reserva para tu cuenta. Se rechazan ids que nombren a Deska, a un agente de programación o a un panel incluido.
- `permissions` y `network` vacíos: el panel no puede notificar, abrir enlaces, copiar ni conectarse a internet. Pide solo lo necesario.

## Paso 2. Cargar el SDK

`index.html`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My First Panel</title>
  <link rel="stylesheet" href="app.css">
  <script src="/__deska/sdk.js"></script>
  <script type="module" src="app.js"></script>
</head>
<body>
  <main>
    <p class="time" id="time">--:--</p>
    <label class="field">
      <span>Time zone</span>
      <select id="zone"></select>
    </label>
  </main>
</body>
</html>
```

Notas del tutorial:
- `/__deska/sdk.js` no está en tu carpeta: Deska lo sirve dentro de cada panel y define `window.deska`.
- Debe cargarse como script clásico antes de cualquier código que lo use.

**Nota del proyecto:** el tutorial carga `app.js` como `type="module"`. Nuestro `docs/plataforma-deska/ejemplo-panel-minimo/index.html` usa script clásico. Ambas formas deberían funcionar porque el SDK va antes; no lo hemos probado.

## Paso 3. Aplicar el tema de Deska

`app.css`:

```css
body {
  margin: 0;
  background: var(--deska-bg);
  color: var(--deska-text);
  font: 13px/1.45 var(--deska-font-ui);
}

select {
  color: var(--deska-text);
  background: var(--deska-surface);
  border: 1px solid var(--deska-border);
  border-radius: var(--deska-radius-small);
}

select:focus-visible {
  outline: 2px solid var(--deska-focus);
}
```

Nota del tutorial: los 16 tokens están en "Tokens del tema" (https://deska.dev/docs/panel-theming). El panel Theme Inspector muestra cada uno con su contraste.

**Nota del proyecto:** `--deska-radius-small` aparece en el tutorial, pero en nuestra documentación previa solo listamos `--deska-radius`. Verificar en la página de temas.

## Paso 4. Escribir el panel en cinco pasos

`app.js`:

```javascript
const $ = (id) => document.getElementById(id)

// 1. Espera a Deska: el panel, el tema, sus permisos, el idioma.
const init = await deska.ready()

// 2. Carga lo que el panel guardó la última vez. null es la primera vez.
let zone = (await deska.storage.get('zone')) ?? Intl.DateTimeFormat().resolvedOptions().timeZone

// 3. Dibuja, y pon la hora bajo el nombre del panel en el lienzo.
function render() {
  const time = new Intl.DateTimeFormat(init.locale, { timeZone: zone, timeStyle: 'short' }).format(new Date())
  $('time').textContent = time
  deska.setTitle(`${zone.split('/').pop().replaceAll('_', ' ')} ${time}`)
}

for (const name of Intl.supportedValuesOf('timeZone')) $('zone').add(new Option(name, name))
$('zone').value = zone

// 4. Guarda cuando la persona cambia algo. Toda llamada puede fallar con un código.
$('zone').addEventListener('change', async () => {
  zone = $('zone').value
  render()
  try {
    await deska.storage.set('zone', zone)
  } catch (err) {
    console.warn(`Could not save: ${err.code}`)
  }
})

// 5. Avanza solo mientras alguien puede ver el panel.
let timer = null
function start() {
  render()
  timer = setInterval(render, 15_000)
}
deska.on('visibility', ({ visible }) => {
  clearInterval(timer)
  if (visible) start()
})
if (deska.visible) start()
else render()
```

Explicación de cada paso (resumen del tutorial):
1. `deska.ready()` devuelve panel, tema, permisos e idioma. Nada de Deska funciona antes.
2. `deska.storage` es el almacenamiento persistente. El sandbox no tiene `localStorage` ni cookies. Imágenes y archivos van en `deska.files`.
3. `deska.setTitle` muestra una línea bajo el nombre del panel (máximo 60 caracteres). Valores `null`, vacíos o más largos se rechazan con `invalid_args`; no se recortan.
4. Las llamadas pueden fallar con códigos como `storage_full`, `permission_denied` o `not_focused`. El tutorial remite a "Códigos de error y límites" (doce códigos).
5. `deska.on('visibility')` avisa cuando el panel se oculta (dock plegado o vista lejana). Hay que detener temporizadores y animaciones y reanudar al volver a verse.

Advertencia: un panel puede recargarse en cualquier momento (dock, actualización, reinicio de Deska). Guarda lo importante y reconstruye desde lo que devuelve `deska.ready()`.

Resultado esperado: el reloj muestra la hora en la zona elegida, la línea de título muestra zona y hora, y la zona elegida se conserva tras recargar.

**Notas del proyecto sobre este código:**
- Usa `deska.visible`. No aparece en nuestras notas de la referencia del SDK; verificar antes de usarlo.
- Usa `init.locale`, `deska.on('visibility')` y `deska.setTitle`. Confirmar que existen en la versión 2.11.0.
- Usa `await` en el nivel superior dentro de un módulo; por eso el tutorial pide `type="module"`.

## Paso 5. Ponerlo en el escritorio

Ruta en la app:
1. Marketplace → Yours → My panels → **Create a panel**.
2. Elegir **Load a folder** y seleccionar la carpeta que contiene `panel.json`.
3. Deska valida, indica qué corregir, añade el panel al escritorio y lo recarga cada vez que guardas.
4. La carpeta aparece en **Loaded folders**, marcada como *Ready* o con problemas.
5. Cambiar el tema de Deska para revisar modo claro y oscuro.

Alternativa con vista previa (no sustituye a cargar en Deska):

```shell
git clone https://github.com/0xPasho/deska-panels-examples.git
cd deska-panels-examples
npm install
npm run preview -- starter                 # el tutorial terminado
npm run preview -- ruta/a/my-first-panel   # tu propia carpeta
```

Advertencia: la vista previa es un sustituto. Carga la carpeta en Deska antes de enviar, porque ese es el entorno real.

### Lo que un panel no puede hacer (tutorial)

- Crear marcos, workers ni cargar scripts externos. Para contenido embebido, usar `deska.embed`.
- Conectarse a sitios fuera de `network` o sin CORS (el origen del panel es opaco).
- Enviar formularios, abrir ventanas emergentes o llamar a `alert()`. Usar `deska.openUrl` para enlaces.
- Guardar secretos o tokens.
- Capturar el teclado. Para pedir atención, usar `deska.notify`.

## Paso 6. Enviarlo

Requisitos antes del primer envío:
- Cambiar `id`, `name` y `author` por los propios.
- Carpeta `screenshots/` junto a `panel.json` con 1 a 5 imágenes (PNG, JPEG o WebP; máximo 2 MB cada una; 320 a 4.096 px por lado).

Ruta en la app: en **Loaded folders**, pulsar **Submit…** (el tutorial dice "Enviar…" en la versión en español), describir los cambios y confirmar. La respuesta aparece en **Your panels**, dentro de **Create a panel**.

Advertencias:
- Cualquier cuenta con sesión iniciada puede enviar.
- Deska revisa cada versión antes de instalarla.
- Sube `version` en cada envío: una versión enviada nunca cambia y su número queda reservado aunque sea rechazada.

## Paso 7. Actualizarlo

Reglas:
- Conservar el `id` para siempre. Con otro `id` se crea un panel nuevo, sin instalaciones previas.
- `version` debe ser mayor que todas las enviadas, incluidas las rechazadas.

Pasos en la app:
1. Subir `version` en `panel.json`.
2. En **Create a panel**, dentro de **Your panels**, pulsar **Update…** en el panel.
3. Carpeta: pulsar **Load a folder** o **Use this folder** (si ya estaba cargada). El nombre de la carpeta no importa.
4. Revisar la versión, los permisos nuevos y las capturas, y enviar.

Resultado: tras aprobarse, la actualización llega a quienes instalaron el panel. Si pide un permiso o sitio nuevo, se pregunta antes.

## Crear con un agente

El tutorial propone pedir la carpeta a Dex, Claude Code, Codex u otro agente. Después, cargarla tú en Deska: el veredicto lo dan las revisiones de Deska, no el agente.

Prompt sugerido por el tutorial:

```text
Crea un panel de la comunidad de Deska en esta carpeta. Sigue https://deska.dev/docs/build-panels.

- La carpeta es el panel: panel.json en su raíz y HTML, CSS y JavaScript sin más.
  Sin paso de compilación, sin servidor, sin CDN: todo archivo que carga el panel vive en la carpeta.
- panel.json sigue https://deska.dev/docs/panel-manifest: schema 1, un id en minúsculas que
  no cambia nunca una vez enviado el panel, name, version (semver, que sube en cada
  entrega), description, author, icon, category, permissions, network, sdk y
  contributes.panel.entry.
- Carga el SDK con <script src="/__deska/sdk.js"></script> y espera deska.ready() antes de
  todo. Habla con Deska solo a través de window.deska (https://deska.dev/docs/panel-sdk).
  Toda llamada puede fallar con un código de error: manéjalo.
- Corre en un sandbox (https://deska.dev/docs/panel-sandbox): guarda el estado con
  deska.storage, nunca localStorage, indexedDB ni cookies; dibuja los iconos como SVG en línea.
- Dale estilo con las variables del tema de Deska (--deska-bg, --deska-text, --deska-surface,
  --deska-border, --deska-focus, --deska-font-ui) para que se lea en temas oscuros y claros
  (https://deska.dev/docs/panel-theming).
- Pide lo mínimo: en "permissions" solo lo que el panel usa, y en "network" cada host del
  que trae datos.
- Para saber quién lo usa, usa Iniciar sesión con Deska (https://deska.dev/docs/panel-sign-in):
  declara "account" y pide solo los campos que el panel muestra (name, email, username,
  avatar).
- Agrega screenshots/ con 1 a 5 imágenes del panel antes de enviarlo.
- Cuando termines, dime que cargue la carpeta en Deska (Crear un panel, Cargar una carpeta)
  y corrige cada problema que liste.
```

Advertencia: lee qué permisos y sitios pide el panel antes de enviarlo; se muestran a quien lo instala.

## Enlaces del tutorial

Los enlaces relativos (`/docs/...`) se resuelven sobre https://deska.dev (la versión en español usa `/es/docs/...`).

- Repositorio de ejemplos: https://github.com/0xPasho/deska-panels-examples
- Ejemplo Theme Inspector: https://github.com/0xPasho/deska-panels-examples/tree/main/panels/theme-inspector
- Ejemplos de panel: https://deska.dev/docs/panel-examples
- Referencia de panel.json: https://deska.dev/docs/panel-manifest
- Tokens del tema: https://deska.dev/docs/panel-theming
- Referencia del SDK: https://deska.dev/docs/panel-sdk
- Sandbox: https://deska.dev/docs/panel-sandbox
- Códigos de error y límites: https://deska.dev/docs/panel-errors
- Pruebas y depuración: https://deska.dev/docs/panel-debugging
- Envío y revisión: https://deska.dev/docs/panel-publishing
- Visión general de paneles: https://deska.dev/docs/build-panels
- Iniciar sesión con Deska: https://deska.dev/docs/panel-sign-in

## Discrepancias con lo que ya teníamos documentado

- **Almacenamiento:** el tutorial dice valores JSON de hasta 256 KB. Nuestra `docs/plataforma-deska/deska-paneles.md` dice hasta 32 MB (con sdk 7 o superior) y 64 KB por llamada en versiones anteriores. Hay que verificar en `/docs/panel-sdk`.
- **`sdk`:** el tutorial usa `"sdk": 1` en el manifiesto y el código usa `deska.visible` y `deska.on('visibility')`. Nuestro `docs/plataforma-deska/ejemplo-panel-minimo/panel.json` usa `"sdk": 3`.
- **Menús:** el tutorial en español dice "Tuyos / Mis paneles / Crear un panel / Cargar una carpeta / Carpetas cargadas / Enviar… / Tus paneles / Actualizar…". La app en inglés muestra "Yours / My panels / Create a panel / Load a folder / Loaded folders / Your panels". Usa los textos que muestre tu app.
- **Enviar:** el tutorial no nombra el botón en inglés; la captura de la app no muestra "Submit" hasta tener carpetas cargadas.
