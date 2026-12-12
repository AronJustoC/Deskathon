# Dirección visual del dashboard

Aplica a `ui/src`. Concreta y, donde se indica, corrige `ui/docs/guia-de-diseno.md` (la guía sigue vigente en todo lo que este documento no toca). Fuentes: `ui/docs/referencias/ref-01.png` a `ref-11.png`, `ui/docs/referencias/analisis.md`, `ui/PRODUCT.md` y el suelo de calidad de Impeccable (`craft-floor.md`). Cada decisión lleva un código **Dn**. Contrastes calculados con la fórmula de luminancia relativa de WCAG 2.x el 2026-12-11.

## 1. Diagnóstico de la maqueta actual

1. **Cuatro tarjetas clonadas.** Mismo blanco, mismo borde, misma sombra y misma estructura en Procesador, Memoria, Disco y Programas. Nada indica el tipo de métrica ni cuál importa más. Es el anti-patrón "tarjetas iguales como estructura" de Impeccable.
2. **Sin punto focal.** La frase de estado ("Tu disco está casi lleno") es un `h1` suelto sobre el fondo gris, y "Analizar" queda sola, alineada a la derecha en otra fila. La conclusión principal pesa lo mismo que una etiqueta.
3. **El mismo dato se repite y hay relleno sin contenido.** "80 %" aparece como cifra, como "Uso 80 %" y como barra. "En comparación con el uso habitual" no compara nada, y cada tarjeta lleva mini barras "Qué ocupa más" de 6 px sin etiqueta ni valor.
4. **Cabecera de tarjeta sin tratamiento.** No hay icono ni badge de estado. El aviso de Disco es un triángulo pegado al texto, en gris.
5. **La navegación parece texto corrido.** Son enlaces de 14 px subrayados, sin contenedor ni estado activo de pestaña, y la marca "Companion" va en negrita al mismo nivel.
6. **Lista y Cuarentena sin jerarquía.** El riesgo es un contorno de 1 px que se pierde. La fila seleccionada usa `border-left` de 4 px (anti-patrón de Impeccable). El orden visual depende de CSS `order`, y Cuarentena es una línea con puntos medios.

## 2. Tarjetas

### D1. Superficie por tipo de métrica

El tinte es solo fondo. El texto encima es siempre `#111827` o `#4B5563`; ningún texto va en color del tinte.

| Tarjeta | Superficie claro | Superficie oscuro | Motivo |
|---|---|---|---|
| Procesador | lavanda `#EEF0FF` | `#1F2137` | ref-01 "Operations" |
| Memoria | celeste `#E6F2F5` | `#16272B` | ref-01 "Data transfer" |
| Disco | arena `#F6F1E7` | `#29241B` | tercer tono frío/neutro; no es ámbar de riesgo (el chip de riesgo lleva borde, D7) |
| Programas en marcha | blanco `#FFFFFF` | `#1C1C1E` | es un conteo sin capacidad, sin barra |
| Qué ocupa tu disco (gráfica) | blanco `#FFFFFF` | `#1C1C1E` | ref-05: datos sobre blanco |
| Recomendaciones, Cuarentena | blanco `#FFFFFF` | `#1C1C1E` | listas de lectura larga |
| Destacada (estado) | `#111827` | `#F3F4F6` (invertida) | ref-01 "Upgrade" |

Se descarta del ref-01 el rayado gris de las barras "vacías" y la barra lateral negra. Del ref-03 se descartan las tarjetas de 5 pasteles: aquí hay 3 tintes como máximo y nunca llevan significado (el significado va en texto).

### D2. Forma común

- Radio: **20 px** (`--radio-tarjeta`). Corrige los 16 px de la guía §4: ref-01, ref-05 y ref-08 miden entre 20 y 24 px.
- Borde: `1px solid rgb(17 24 39 / 0.06)` en todas las tarjetas claras (blancas y tintadas). En oscuro: `1px solid #3F3F46`.
- Sombra (claro): `0 1px 2px rgb(16 24 40 / 0.05), 0 4px 12px rgb(16 24 40 / 0.05)`. Lleva desplazamiento y desenfoque, que es lo que exige el craft-floor. En oscuro no hay sombra.
- Relleno: 24 px en las tarjetas grandes y 20 px en las compactas (D5). En móvil, 16 px.
- Gap interno vertical: 16 px entre cabecera, cifra y barra; 4 px entre la cifra y su línea secundaria.

### D3. Cabecera de tarjeta

- Fila `flex`, `items-center`, `justify-between`, alto 40 px.
- Izquierda: icono en contenedor circular de **40 px**, fondo `#FFFFFF` sobre tintes y `#F4F5F7` sobre blanco (oscuro: `#2A2A2E`). Icono Lucide de 20 px, trazo 1,75, color `#111827` (oscuro `#F3F4F6`), `aria-hidden`. Gap de 12 px y después el título 18 px/500.
- Iconos: Procesador `cpu`, Memoria `memory-stick`, Disco `hard-drive`, Programas `app-window`, Qué ocupa `folder-open`, Recomendaciones `list-checks`. Cuarentena `archive-restore`. Destacada `hard-drive` o el icono de la métrica que provoca el estado.
- Derecha: badge de estado (D6).

### D4. Cifra grande

- 40 px, peso 500, altura de línea 1, `letter-spacing: -0.02em`, `tabular-nums`, color `#111827`.
- Unidad y total en la misma línea base, como en ref-01 ("780 / 1 000"): `445 GB` en 40 px y después ` / 512 GB` en 16 px/400 `#4B5563`.
- Debajo, 14 px/400 `#4B5563`, una frase que traduce el dato: "Te quedan 67 GB libres". Esta línea sustituye a "En comparación con el uso habitual", que se elimina.
- La cifra no se repite en otro texto de la tarjeta. El porcentaje vive solo en el badge.

### D5. Barras dentro de la tarjeta

**Barra segmentada** (ref-01), solo para Disco y Memoria, que tienen un total fijo:

- 10 segmentos en `grid grid-cols-10 gap-1` (4 px). Cada segmento mide 16 px de alto con radio 6 px. Un segmento representa el 10 %, y se rellenan `Math.round(pct / 10)`.
- Segmento lleno: `#1D4ED8` (oscuro `#7AA2FF`). Segmento vacío: `#FFFFFF` con borde `1px solid rgb(17 24 39 / 0.10)` (oscuro: `#2A2A2E` sin borde). Sin rayado ni guiones.
- Contenedor con `role="progressbar"`, `aria-valuenow` con el porcentaje exacto (no el redondeado) y `aria-label="Disco, 80 por ciento usado"`.

**Barra continua**, para Procesador (valor instantáneo, no capacidad) y para las filas de la gráfica (D11):

- 10 px de alto, radio 999 px, pista `#E5E7EB` sobre blanco o `#FFFFFF` sobre tinte, relleno `#1D4ED8`.

**Programas en marcha** no lleva barra: cifra "12", la línea "programas en marcha" y, en 14 px, "El que más memoria usa: Navegador · 2,1 GB".

Una sola tinta de relleno (el acento) en todas las barras, para mantener el acento único de la guía §2.

### D6. Badge de estado (píldora)

- Normal: **píldora oscura** con fondo `#111827`, texto `#FFFFFF`, 14 px/500, alto 28 px, relleno horizontal 12 px, radio 999 px, `tabular-nums`. Contenido: "80 % usado" (ref-01 "72% Used", subido de 12 a 14 px). En oscuro se invierte: fondo `#F3F4F6` y texto `#111827`.
- Aviso (más del 85 % en Disco o Memoria): la píldora oscura se sustituye por una tintada con fondo `#FEF3C7`, borde `1px solid #92400E`, texto `#92400E`, icono `triangle-alert` de 16 px y la palabra "Casi lleno". El porcentaje pasa a la línea de D4 ("87 % usado · te quedan 67 GB").
- Procesador por encima del 90 % durante la medición: el mismo chip de aviso con "Muy ocupado".

### D7. Tarjeta destacada (frase de estado principal)

Es la única tarjeta oscura de la pantalla, con el estilo "Upgrade" de ref-01.

- Fondo `#111827`, mismo radio 20 px, sin borde, misma sombra que el resto, relleno 24 px. Ocupa la primera celda de la rejilla (D12).
- Contenido de arriba abajo:
  1. Icono en círculo de 40 px, fondo `#1F2937`, icono 20 px `#FFFFFF`.
  2. `h2` de 24 px/600, altura de línea 1,25, `#FFFFFF`. Es la frase de estado: "Tu disco está casi lleno".
  3. 16 px/400 `#D1D5DB`, máximo 2 líneas: "Puedes liberar hasta 3,1 GB. Nada se borra: todo va a cuarentena."
  4. Botón píldora con fondo `#FFFFFF`, texto `#111827` 16 px/500, alto 44 px, relleno horizontal 20 px, radio 999 px, icono `arrow-right` de 20 px a la derecha. Texto "Ver qué liberar". Lleva a `#liberar` y mueve el foco al título de esa zona.
- Anillo de foco dentro de esta tarjeta: `#93B4FF`, porque `#1D4ED8` sobre `#111827` da 2,65:1 y no cumple.
- Variante "todo bien": icono `circle-check`, "Tu equipo está en buen estado", texto "No hace falta liberar nada ahora" y el botón cambia a "Analizar de nuevo".
- Se descarta el degradado de "Insights" (ref-05) y el logotipo de color de ref-01.

## 3. Navegación

### D8. Barra superior con pestañas de texto en píldora (ref-05 y ref-06), no barra lateral de iconos

Motivos:

- PRODUCT.md define a una persona no técnica que debe entender el estado en menos de un minuto. Una barra lateral de solo iconos (ref-01, ref-02, ref-09, ref-11) obliga a adivinar qué significa cada icono.
- Hay 3 destinos en una sola página (guía §5). Una columna lateral de 72 px para 3 anclas desperdicia ancho y compite con la tarjeta destacada.

Especificación:

- Fila de 64 px de alto: a la izquierda "Companion" en 18 px/600 con un icono de 24 px; en el centro, el grupo de pestañas; a la derecha, el botón "Analizar".
- Grupo de pestañas: contenedor `#FFFFFF`, radio 999 px, borde `1px solid rgb(17 24 39 / 0.06)`, relleno 4 px, gap 4 px.
- Pestaña: alto 44 px, relleno horizontal 18 px, radio 999 px, 16 px/500. Inactiva: transparente con texto `#4B5563`. Hover: fondo `#F3F4F6` con texto `#111827`. Activa: fondo `#111827`, texto `#FFFFFF` y `aria-current="location"`.
- Textos: "Estado", "Qué liberar", "Cuarentena (2)". El número sale del total en cuarentena y se omite si es 0.
- La pestaña activa se calcula con `IntersectionObserver` sobre las tres secciones (`rootMargin: "-40% 0px -55% 0px"`).
- En móvil (menos de 640 px) el grupo pasa a scroll horizontal debajo de la marca y "Analizar" se queda arriba a la derecha como botón de icono de 44 px con `aria-label="Analizar"`.

## 4. Tipografía

### D9. Familia: Geist Variable (`@fontsource-variable/geist`, ya instalada y servida en local)

Corrige la guía §3, que pide Inter. Inter no está instalada; Geist se sirve sin CDN, como exige PRODUCT.md, tiene cifras tabulares y es la grotesca de ref-05 y ref-06. Respaldo: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.

| Rol | Tamaño | Peso | Altura de línea | Tracking | Extra |
|---|---|---|---|---|---|
| Título de página `h1` ("Estado de tu equipo") | 32 px (2rem) | 600 | 1,2 | -0,02em | `text-wrap: balance` |
| Frase destacada `h2` | 24 px (1,5rem) | 600 | 1,25 | -0,01em | balance |
| Título de zona `h2` ("Qué liberar") | 22 px (1,375rem) | 600 | 1,3 | -0,01em | |
| Título de tarjeta | 18 px (1,125rem) | 500 | 1,35 | 0 | |
| Cifra grande | 40 px (2,5rem) | 500 | 1 | -0,02em | `tabular-nums` |
| Unidad junto a la cifra | 16 px | 400 | 1 | 0 | `#4B5563` |
| Cuerpo | 16 px | 400 | 1,5 | 0 | máximo 65ch |
| Datos (filas, barras, ayudas) | 14 px | 400 | 1,45 | 0 | `tabular-nums` en números |
| Valor de barra / tamaño en fila | 14 px y 16 px | 600 | 1,45 | 0 | `tabular-nums` |
| Badge y chip | 14 px | 500 (badge), 600 (chip de riesgo) | 1 | 0 | |

- Mínimo 14 px en toda la pantalla.
- Número y unidad separados por U+202F ("412 GB"), y los miles también ("4 200").
- `font-variant-numeric: tabular-nums` en `body` para que los números no bailen con el stream.

## 5. Lista de recomendaciones

### D10. Fila y chip de riesgo (ref-02)

**Fila**

- Rejilla `grid-cols-[44px_1fr_auto_auto_auto]`, gap 16 px, alto mínimo 72 px, relleno 12 px vertical y 16 px horizontal, radio 12 px. Entre filas no hay divisor: se separan 4 px con `gap`.
- Columnas en orden:
  1. Casilla nativa de 24 px con `accent-color: #1D4ED8` dentro de una `label` de 44 × 44 px.
  2. Título 16 px/500 `#111827`, y debajo la consecuencia en 14 px `#4B5563` ("Se vuelve a descargar si hace falta").
  3. Chip de riesgo.
  4. Tamaño 16 px/600 `tabular-nums` alineado a la derecha, ancho mínimo 80 px ("2 GB").
  5. Botón "Ver detalle" de 44 px con icono `chevron-right` de 20 px. Es el equivalente a la flecha → de ref-02, pero con texto.
- Hover: fondo `#F9FAFB`.
- Seleccionada: fondo `#EFF4FF` y `box-shadow: inset 0 0 0 1px #1D4ED8`. Sustituye el `border-left` de 4 px de la guía §6.3 (anti-patrón de Impeccable).
- En móvil, la fila pasa a 2 líneas: casilla y título arriba; chip, tamaño y "Ver detalle" abajo.
- El orden se hace en datos (riesgo alto, medio, bajo; después tamaño descendente), nunca con CSS `order`.

**Chip de riesgo (tintado)**

- Píldora de 28 px de alto, relleno horizontal 10 px, gap 6 px, icono de 16 px y palabra en 14 px/600, borde de 1 px del color de texto.

| Nivel | Fondo | Texto, icono y borde | Icono |
|---|---|---|---|
| Seguro | `#DCFCE7` | `#166534` | `shield-check` |
| Revisar | `#FEF3C7` | `#92400E` | `triangle-alert` |
| Arriesgado | `#FEE2E2` | `#B91C1C` | `octagon-alert` |

El borde es obligatorio: `#FEF3C7` sobre arena da 1,01:1 y sin borde el chip no se distingue.

- **Cabecera de la lista:** título "Qué liberar" y, a la derecha, "Seleccionaste 1 · 2 GB" en 14 px y el botón principal "Mover a cuarentena" (fondo `#1D4ED8`, radio 999 px, alto 44 px).
- Se descarta de ref-02 la columna de categoría en azul ("Application Security"), porque es jerga.

## 6. Gráfica

### D11. Una barra horizontal por categoría. No se usa donut

Decisión: tarjeta "Qué ocupa tu disco" con hasta 6 filas en orden descendente. Cada fila tiene etiqueta (14 px/400 `#111827`) a la izquierda, valor (14 px/600 `tabular-nums`) a la derecha y debajo una barra continua de 10 px. La fila mayor se rellena con `#1D4ED8` y las demás con `#6B7280` (3,90:1 contra la pista `#E5E7EB`). Gap de 16 px entre filas. Si hay más categorías, se ofrece "Ver todo".

Por qué no el donut de ref-02:

- **El donut solo cumple WCAG 1.4.1 si cada sector lleva etiqueta y valor en texto.** Con 6 categorías, las etiquetas no caben en sectores menores del 5 %, y una leyenda aparte obliga a emparejar por color, que es justo lo que la regla prohíbe.
- Comparar ángulos es menos preciso que comparar longitudes sobre una base común, y el público no técnico necesita saber "qué ocupa más" de un vistazo.
- La guía §7 ya lo prohíbe; esta decisión la mantiene.

Además, la gráfica va con una `<table class="sr-only">` equivalente (categoría, tamaño).

## 7. Fondo, rejilla y densidad

### D12. Página y rejilla

- Fondo de página `#F4F5F7` (oscuro `#121212`). No hay marco blanco exterior: el marco redondeado de ref-01 y ref-02 es presentación de Dribbble, no producto.
- Contenedor de 1120 px como máximo, con márgenes laterales de 16, 24 y 32 px.
- Ritmo vertical: 24 px entre la barra superior y el `h1`, 24 px entre el `h1` y la rejilla, 64 px entre zonas, 24 px entre el título de zona y su contenido. Siempre hay más aire encima de un título que debajo.
- Rejilla de escritorio (≥ 1024 px), 12 columnas, gap de 24 px:
  - Fila 1 (alto mínimo 216 px): Destacada (cols 1-4) | Disco (5-8) | Memoria (9-12).
  - Fila 2: "Qué ocupa tu disco" (cols 1-8, alto mínimo 344 px) | columna de 4 con Procesador encima de Programas en marcha (tarjetas compactas de 160 px de alto mínimo, gap de 24 px). Es el apilado de ref-08.
- Tablet (640-1023 px), 2 columnas con gap de 16 px: Destacada a ancho completo; Disco y Memoria; "Qué ocupa" a ancho completo; Procesador y Programas.
- Móvil: 1 columna con gap de 16 px, en el orden Destacada, Disco, Memoria, Procesador, Programas y "Qué ocupa".
- Densidad: 6 tarjetas en la zona Estado, una métrica por tarjeta y ningún otro dato.

Debajo, a ancho completo, van Recomendaciones y Cuarentena (tarjetas blancas). Cuarentena tiene cabecera con icono, una cifra de 40 px ("0,8 GB" y debajo " · 1 elemento") y la línea "Puedes devolverlo cuando quieras". Las filas tienen el mismo formato que D10, sin casilla ni chip: nombre, fecha en 14 px, tamaño y el botón secundario "Restaurar".

## 8. Estados

### D13. Estados interactivos y de datos

| Estado | Tratamiento |
|---|---|
| Foco | `outline: 2px solid #1D4ED8; outline-offset: 2px` en todo control (`:focus-visible`). Dentro de la destacada, `#93B4FF`. En oscuro, `#93B4FF`. Las tarjetas no son enfocables (no son interactivas). |
| Hover | Botón principal: `#1D4ED8` pasa a `#1E40AF`. Píldora oscura y botón de la destacada: `#111827` pasa a `#1F2937` / `#FFFFFF` pasa a `#F3F4F6`. Pestaña: fondo `#F3F4F6`. Fila: `#F9FAFB`. Botón secundario: fondo `#F4F5F7`. Transición de 150 ms `ease-out` solo en color de fondo y borde. Las tarjetas de métrica no tienen hover, porque no son clicables. |
| Seleccionado | Fila: fondo `#EFF4FF` + `inset 0 0 0 1px #1D4ED8` + casilla marcada. Pestaña: píldora `#111827`. |
| Deshabilitado | Botón: fondo `#FFFFFF`, borde `1px dashed #6B7280`, texto `#4B5563`, `aria-disabled="true"` y la ayuda visible al lado ("Marca al menos una recomendación"). Fila ya movida: casilla `disabled`, texto `#4B5563` y chip sustituido por "Ya está en cuarentena" con icono `archive`. |
| Error | Dentro de la tarjeta: se sustituye la cifra por un bloque con borde `2px solid #B91C1C`, radio 12 px, relleno 16 px, icono `circle-alert` de 20 px `#B91C1C`, título 16 px/600 ("No se pudo medir el disco"), qué hacer en 14 px y el botón secundario "Reintentar". `role="alert"`. La tarjeta mantiene el tinte y la cabecera. |
| Vacío | En la lista: icono en círculo de 40 px (`#F4F5F7`), frase de 16 px "No hay nada que liberar ahora" y el botón "Analizar de nuevo". En Cuarentena: "Cuarentena vacía. Lo que muevas aparecerá aquí". |
| Carga | Las tarjetas mantienen tinte, radio, cabecera real (icono y título) y su altura final. La cifra se sustituye por un bloque de 160 × 40 px; la línea secundaria por uno de 120 × 14 px; la barra por 10 segmentos (o una barra) en `rgb(17 24 39 / 0.08)`, radio 6 px, sin brillo ni animación. Un `<p role="status" aria-live="polite">Midiendo tu equipo…</p>` visible bajo el `h1`. La destacada en carga muestra bloques `#1F2937` sobre `#111827`. |

Movimiento: sin entradas animadas, contadores ni llenado de barras. Con `prefers-reduced-motion: reduce`, las transiciones duran 0 ms.

Superficies del navegador (craft-floor): `::selection` con fondo `#BFD1FF` y texto `#111827`; `caret-color: #1D4ED8`; `scrollbar-color: #9CA3AF transparent`; `text-underline-offset: 3px` en enlaces.

## 9. Contraste (WCAG 2.x, calculado)

Mínimos: texto ≥ 4,5:1; componentes gráficos y foco ≥ 3:1.

### Modo claro

| Superficie | `#111827` texto | `#4B5563` secundario | `#1D4ED8` acento / relleno / foco |
|---|---|---|---|
| Página `#F4F5F7` | 16,26 | 6,93 | 6,14 |
| Blanco `#FFFFFF` | 17,74 | 7,56 | 6,70 |
| Lavanda `#EEF0FF` | 15,66 | 6,67 | 5,92 |
| Celeste `#E6F2F5` | 15,53 | 6,62 | 5,87 |
| Arena `#F6F1E7` | 15,76 | 6,71 | 5,95 |
| Fila seleccionada `#EFF4FF` | 16,10 | 6,86 | 6,08 |
| Fila hover `#F9FAFB` | n/a | 7,23 | 6,41 |

| Par | Contraste |
|---|---|
| Destacada: `#FFFFFF` / `#111827` | 17,74 |
| Destacada: `#D1D5DB` / `#111827` | 12,04 |
| Destacada: foco `#93B4FF` / `#111827` | 8,63 |
| Destacada: `#1D4ED8` / `#111827` (por eso no se usa) | 2,65 (falla) |
| Badge oscuro: `#FFFFFF` / `#111827` | 17,74 |
| Badge oscuro hover: `#FFFFFF` / `#1F2937` | 14,68 |
| Botón principal: `#FFFFFF` / `#1D4ED8`; hover `#1E40AF` | 6,70; 8,72 |
| Chip Seguro `#166534` / `#DCFCE7` | 6,49 |
| Chip Revisar `#92400E` / `#FEF3C7` | 6,37 |
| Chip Arriesgado `#B91C1C` / `#FEE2E2` | 5,30 |
| Borde de chip Revisar `#92400E` / arena `#F6F1E7` | 6,30 |
| Fondo de chip Revisar `#FEF3C7` / arena (por eso lleva borde) | 1,01 |
| Pestaña hover `#111827` / `#F3F4F6` | 16,12 |
| Segmento lleno `#1D4ED8` / segmento vacío `#FFFFFF` | 6,70 |
| Barra mayor `#1D4ED8` / pista `#E5E7EB` | 5,41 |
| Barras restantes `#6B7280` / pista `#E5E7EB` | 3,90 |
| Borde de botón deshabilitado `#6B7280` / `#FFFFFF` | 4,83 |
| Pista `#E5E7EB` / `#FFFFFF` (decorativa, el valor está en texto) | 1,24 |

### Modo oscuro

| Superficie | `#F3F4F6` texto | `#A1A1AA` secundario | `#7AA2FF` acento |
|---|---|---|---|
| Página `#121212` | 17,02 | 7,31 | 7,53 |
| Superficie `#1C1C1E` | 15,46 | 6,64 | 6,84 |
| Lavanda `#1F2137` | 14,34 | 6,16 | 6,34 |
| Celeste `#16272B` | 14,04 | 6,03 | 6,21 |
| Arena `#29241B` | 14,01 | 6,01 | 6,19 |
| Fila seleccionada `#1E2A44` | 12,98 | 5,57 | 5,74 |

| Par | Contraste |
|---|---|
| Destacada invertida: `#111827` / `#F3F4F6` | 16,12 |
| Destacada invertida: `#374151` / `#F3F4F6` | 9,37 |
| Destacada invertida: foco `#1D4ED8` / `#F3F4F6` | 6,09 |
| Badge invertido `#111827` / `#F3F4F6` | 16,12 |
| Segmento lleno `#7AA2FF` / vacío `#2A2A2E` | 5,74 |
| Barra `#7AA2FF` / pista `#3F3F46` | 4,20 |
| Chip Seguro `#4ADE80` / `#14301F` | 8,19 |
| Chip Revisar `#FBBF24` / `#33270D` | 8,76 |
| Chip Arriesgado `#F87171` / `#3A1A1A` | 5,65 |
| Foco `#93B4FF` / `#1C1C1E`; / `#121212` | 8,27; 9,11 |

## 10. Cambios para implementar (en orden)

Rutas bajo `/home/aron/2027/Deskathon/ui/src`. Datos de ejemplo locales hasta conectar la API; no se añade ninguna dependencia nueva (Lucide, Geist, cva y Tailwind ya están).

1. **`index.css`**
   - Mantener los imports.
   - En `:root`, añadir tokens: `--fondo #F4F5F7`, `--superficie #FFFFFF`, `--texto #111827`, `--texto-2 #4B5563`, `--acento #1D4ED8`, `--acento-hover #1E40AF`, `--tinte-lavanda #EEF0FF`, `--tinte-celeste #E6F2F5`, `--tinte-arena #F6F1E7`, `--destacada #111827`, `--destacada-2 #D1D5DB`, `--pista #E5E7EB`, `--borde-tarjeta rgb(17 24 39 / 0.06)`, `--sombra-tarjeta 0 1px 2px rgb(16 24 40 / 0.05), 0 4px 12px rgb(16 24 40 / 0.05)` y `--radio-tarjeta 20px`. Añadir también los 3 pares de chip de riesgo (D10).
   - En `.dark`, los valores oscuros de D1 y §9.
   - Remapear los tokens de shadcn: `--background: var(--fondo)`, `--card: var(--superficie)`, `--foreground: var(--texto)`, `--muted-foreground: var(--texto-2)`, `--primary: var(--acento)`, `--primary-foreground: #FFFFFF`, `--ring: var(--acento)`, `--border: #E5E7EB`.
   - Exponer en `@theme inline` como `--color-tinte-lavanda` y similares, para usar `bg-tinte-lavanda`.
   - En `@layer base`: `body { font-variant-numeric: tabular-nums }`, `::selection`, `caret-color`, `scrollbar-color`, `:focus-visible` (D13) y `@media (prefers-reduced-motion: reduce) { * { transition-duration: 0ms !important } }`.
2. **Borrar** `App.css`, `assets/hero.png`, `assets/react.svg` y `assets/vite.svg`, y quitar sus imports de `App.tsx`.
3. **`textos/es.ts`** (nuevo): un objeto `textos` con todas las cadenas de esta pantalla (títulos, frases de estado, badges, botones, vacíos, errores, "Midiendo tu equipo…").
4. **`datos/ejemplo.ts`** (nuevo): tipos `Metrica { clave: 'procesador'|'memoria'|'disco'|'programas'; usado: number; total?: number; unidad: string; pct?: number }`, `Categoria { nombre: string; bytes: number }`, `Recomendacion { id; titulo; consecuencia; riesgo: 'bajo'|'medio'|'alto'; bytes; enCuarentena: boolean }` y `ElementoCuarentena { id; nombre; fecha; bytes }`. Más un objeto de ejemplo con los valores de la maqueta (disco 445/512 GB, memoria 9,1/16 GB, procesador 23 %, 12 programas, 6 categorías, 3 recomendaciones, 1 elemento en cuarentena) y una función `formatoBytes(n)` que devuelva "1,2 GB" con U+202F.
5. **`components/ui/card.tsx`**: añadir `cva` con la variante `tono: 'blanco'|'lavanda'|'celeste'|'arena'|'destacada'` (por defecto `blanco`). Base: `rounded-[20px] border border-[--borde-tarjeta] shadow-[var(--sombra-tarjeta)] p-6 gap-4 ring-0`; quitar `ring-1` y `py-(--card-spacing)`. `destacada`: `bg-[--destacada] text-white border-0`. Mantener la prop `size` con `sm` = `p-5`.
6. **`components/ui/badge.tsx`**: sustituir las variantes por `oscuro` (D6), `aviso` (D6), `seguro`, `revisar` y `arriesgado` (D10). Base: `h-7 px-3 text-sm rounded-full gap-1.5 [&>svg]:size-4`; los chips de riesgo usan `font-semibold border`.
7. **`components/panel/Tarjetas.tsx`** (nuevo). Exporta:
   - `IconoCirculo({ icono, sobre: 'tinte'|'blanco'|'oscuro' })`, de 40 px (D3).
   - `BarraSegmentada({ pct, etiqueta })` (D5).
   - `BarraUso({ pct, etiqueta, atenuada? })`, continua (D5 y D11).
   - `TarjetaMetrica({ metrica, tono, compacta?, cargando?, error? })`: cabecera D3 con badge D6; cifra D4; segmentada si la clave es `disco` o `memoria`, continua si es `procesador` y ninguna si es `programas`; estados de carga y error D13.
8. **`components/panel/TarjetaDestacada.tsx`** (nuevo): D7, con las variantes `aviso` y `bien`, y el botón que llama a `onVerQueLiberar`.
9. **`components/panel/QueOcupa.tsx`** (nuevo): tarjeta blanca con hasta 6 filas (D11) y la tabla `sr-only`.
10. **`components/panel/Navegacion.tsx`** (nuevo): D8, con `IntersectionObserver` y el botón "Analizar" (secundario: borde `#6B7280`, radio 999 px, alto 44 px, icono `refresh-cw`).
11. **`components/panel/Recomendaciones.tsx`** (nuevo): cabecera con contador y "Mover a cuarentena"; filas D10 con estado local `Set<string>` de seleccionadas; vacío D13. El botón abre el `Dialog` existente con el contenido de la guía §6.5.
12. **`components/panel/Cuarentena.tsx`** (nuevo): cabecera con `IconoCirculo`, cifra D4 y filas con "Restaurar" (D12); vacío D13.
13. **`App.tsx`**: componer con el enlace "Saltar al contenido"; `Navegacion`; `main` dentro del contenedor de 1120 px; `h1` "Estado de tu equipo" con el `role="status"` de carga; `section#estado` con la rejilla D12 (`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-6`; destacada, disco y memoria `lg:col-span-4`; QueOcupa `sm:col-span-2 lg:col-span-8`; `div lg:col-span-4 flex flex-col gap-6` con Procesador y Programas); `section#liberar`; `section#cuarentena`. Añadir un `useState` `cargando` (true durante 800 ms al montar) para poder revisar el esqueleto. **Ojo:** este timer es solo para la revisión visual; se quita al conectar la API.
14. **Fuera de `src`**: actualizar `ui/docs/guia-de-diseno.md` con las cuatro correcciones de este documento (radio 20 px, Geist, fila seleccionada sin `border-left`, barras secundarias `#6B7280`) y los tintes de D1. Cerrar con `bun run build` y `bun run lint` en verde.

## 11. Criterio de aceptación (mirando la pantalla)

1. En la fila superior hay exactamente una tarjeta oscura (`#111827`) con la frase de estado en 24 px, texto de apoyo y un botón blanco en píldora "Ver qué liberar" que lleva a la lista.
2. Disco, Memoria y Procesador tienen fondos distintos (arena, celeste, lavanda). Programas, la gráfica, Recomendaciones y Cuarentena son blancas. Ningún texto está en color del tinte.
3. Cada tarjeta de métrica tiene un icono de 20 px en un círculo de 40 px, título de 18 px, cifra de 40 px con la unidad en 16 px gris en la misma línea y una frase de 14 px debajo. Ninguna repite la cifra en otro texto.
4. Disco y Memoria muestran una barra de 10 segmentos de 16 px de alto; Procesador, una barra continua de 10 px; Programas no tiene barra.
5. Memoria y Procesador llevan arriba a la derecha una píldora oscura "N % usado". Disco (87 % con los datos de ejemplo, por encima del 85 %) muestra en su lugar el chip tintado con borde, icono de triángulo y "Casi lleno".
6. La navegación superior tiene 3 pestañas de texto en píldora; la de la zona visible está en negro con texto blanco. No hay barra lateral.
7. Cada fila de "Qué liberar" tiene casilla, título con consecuencia, chip tintado con borde, icono y palabra, el tamaño a la derecha y "Ver detalle". La fila marcada tiene fondo azul claro y contorno de 1 px, sin barra izquierda gruesa.
8. Al recargar, las tarjetas aparecen primero con icono y título reales y bloques grises sin animación en lugar de cifra y barra, con el texto visible "Midiendo tu equipo…". Pulsando Tab, cada control muestra un anillo azul de 2 px (azul claro dentro de la tarjeta oscura).
