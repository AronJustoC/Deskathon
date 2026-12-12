# Guía de diseño del dashboard

Aplica a `ui/` (React + Vite + TypeScript + Tailwind + shadcn/ui, ADR 0011). Contexto y público: `/home/aron/2027/Deskathon/ui/PRODUCT.md`. Zonas y flujo: `/home/aron/2027/Deskathon/docs/arquitectura/especificacion-frontend.md` (secciones 5, 6, 7 y 8). Es una especificación: los valores se implementan como tokens CSS y variantes de shadcn/ui.

## 1. Principios

1. **Una frase de estado antes que un dato.** Cada tarjeta empieza con una frase en palabras simples ("Tu disco está casi lleno") y debajo el número con su unidad ("445 GB de 512 GB"). Nunca una cifra sin unidad.
2. **Nada pasa sin lista exacta.** Ninguna acción se ejecuta sin mostrar el diálogo con los elementos, y no existe un botón "Limpiar todo".
3. **La reversibilidad se ve.** Cada vez que algo se mueve a cuarentena, el texto dice "Se puede restaurar" y la zona Cuarentena muestra cuántos elementos y cuántos GB se pueden devolver. No se usa la palabra "borrar" para acciones del producto.
4. **Sin jerga.** Rutas, identificadores y términos técnicos solo aparecen dentro de "Ver detalle". Ver sección 10.
5. **Poco por pantalla.** Máximo 6 tarjetas visibles a la vez, una métrica por tarjeta, un solo color de acento.

## 2. Tokens de color

Contraste medido con la fórmula de luminancia relativa de WCAG 2.x (calculado el 2026-12-11). Umbrales: texto ≥ 4,5:1; gráficos, bordes de campo e indicador de foco ≥ 3:1.

### Modo claro

| Token CSS | Valor | Se mide contra | Contraste | Uso |
|---|---|---|---|---|
| `--color-fondo` | `#F4F5F7` | n/a | n/a | Fondo de página |
| `--color-superficie` | `#FFFFFF` | `--color-fondo` | 1,09:1 (se separa con borde, no con contraste) | Tarjetas, diálogos |
| `--color-texto` | `#111827` | fondo / superficie | 16,26:1 / 17,74:1 | Texto principal, cifras |
| `--color-texto-secundario` | `#4B5563` | fondo / superficie | 6,93:1 / 7,56:1 | Etiquetas, ayudas |
| `--color-acento` | `#1D4ED8` | superficie | 6,70:1 | Botón principal, selección, enlaces |
| `--color-acento-texto` | `#FFFFFF` | `--color-acento` | 6,70:1 | Texto sobre botón principal |
| `--color-riesgo-bajo` | `#166534` | superficie | 7,13:1 | Texto, icono y barra de riesgo bajo |
| `--color-riesgo-medio` | `#92400E` | superficie | 7,09:1 | Texto, icono y barra de riesgo medio |
| `--color-riesgo-alto` | `#B91C1C` | superficie | 6,47:1 | Texto, icono y barra de riesgo alto |
| `--color-foco` | `#1D4ED8` | superficie / fondo | 6,70:1 / 6,14:1 | Anillo de foco de 2 px con separación de 2 px |
| `--color-borde` | `#6B7280` | superficie | 4,83:1 | Borde de casilla, campos, botón secundario |
| `--color-borde-suave` | `#E5E7EB` | superficie | 1,24:1 (decorativo) | Divisores de tarjeta; no delimita ningún control |
| `--color-pista` | `#E5E7EB` | superficie | 1,24:1 (decorativo) | Fondo de la barra de uso; el valor siempre está escrito al lado |
| `--color-peligro` | `#B91C1C` | superficie | 6,47:1 | Botón destructivo y avisos de error (igual que riesgo alto) |

### Tintes de tarjeta (D1)

Solo fondo; el texto encima es siempre `--color-texto` o `--color-texto-secundario`. Máximo 3 tintes y sin significado.

| Tarjeta | Claro | Oscuro |
|---|---|---|
| Procesador | lavanda `#EEF0FF` | `#1F2137` |
| Memoria | celeste `#E6F2F5` | `#16272B` |
| Disco | arena `#F6F1E7` | `#29241B` |
| Programas, gráfica, listas | blanco `#FFFFFF` | `#1C1C1E` |
| Destacada (estado) | `#111827` | `#F3F4F6` (invertida) |

### Modo oscuro

Fondo `#121212` y tarjetas `#1C1C1E`, sin resplandores ni degradados (`ui/docs/referencias/analisis.md`, anti-patrones de ref-03 y ref-11).

| Token CSS | Valor | Se mide contra | Contraste |
|---|---|---|---|
| `--color-fondo` | `#121212` | n/a | n/a |
| `--color-superficie` | `#1C1C1E` | `--color-fondo` | 1,10:1 (se separa con borde) |
| `--color-texto` | `#F3F4F6` | fondo / superficie | 17,02:1 / 15,46:1 |
| `--color-texto-secundario` | `#A1A1AA` | fondo / superficie | 7,31:1 / 6,64:1 |
| `--color-acento` | `#7AA2FF` | superficie | 6,84:1 |
| `--color-acento-texto` | `#0B1220` | `--color-acento` | 7,52:1 |
| `--color-riesgo-bajo` | `#4ADE80` | superficie | 9,76:1 |
| `--color-riesgo-medio` | `#FBBF24` | superficie | 10,19:1 |
| `--color-riesgo-alto` | `#F87171` | superficie | 6,15:1 |
| `--color-foco` | `#93B4FF` | superficie / fondo | 8,27:1 / 9,11:1 |
| `--color-borde` | `#8E8E93` | superficie | 5,22:1 |
| `--color-borde-suave` | `#3F3F46` | superficie | 1,63:1 (decorativo) |
| `--color-pista` | `#3F3F46` | superficie | 1,63:1 (decorativo) |
| `--color-peligro` | `#F87171` | superficie | 6,15:1 |

Reglas:
- Un solo acento. Verde, ámbar y rojo existen solo como riesgo (sección 8).
- La pista de la barra y los divisores no llevan información: por eso quedan bajo 3:1. La información va en texto (sección 7).
- Texto sobre `--color-peligro` en modo claro: blanco `#FFFFFF`, 6,47:1.
- Texto sobre `--color-peligro` en modo oscuro: `#0B1220`, 6,77:1.
- Modo por defecto: sigue `prefers-color-scheme`; no hay animación al cambiar. Se aparta de `analisis.md` §4.8 por la ADR 0011 (tokens claro y oscuro).

## 3. Tipografía

**Familia:** Geist Variable (`@fontsource-variable/geist`, open-source, licencia OFL), servida en local sin CDN, porque el producto solo habla con `127.0.0.1` (PRODUCT.md, Restricciones). Respaldo: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Justificación (corrige la versión anterior, que pedía Inter, no instalada; ver `direccion-visual.md` D9): es la grotesca de ref-05 y ref-06, tiene cifras tabulares (`font-variant-numeric: tabular-nums`) y buena legibilidad a 14 px. Subconjunto latín con tildes y ñ para reducir peso.

| Rol | Tamaño | Peso | Altura de línea |
|---|---|---|---|
| Cifra protagonista | 2,5rem (40 px) | 500 | 1,1 |
| Título de página | 1,75rem (28 px) | 600 | 1,25 |
| Título de tarjeta / zona | 1,125rem (18 px) | 600 | 1,35 |
| Cuerpo | 1rem (16 px) | 400 | 1,5 |
| Texto de datos (tablas, listas, etiquetas de barra) | 0,875rem (14 px) | 400 | 1,45 |
| Ayuda y pie | 0,875rem (14 px) | 400 | 1,45 |

- Mínimo absoluto: 0,875rem (14 px). No hay texto de 12 o 13 px en ningún sitio.
- Pesos permitidos: 400, 500, 600. Sin cursiva ni mayúsculas continuas.
- Cifras y tamaños de archivo siempre con `tabular-nums`, número y unidad separados por espacio fino U+202F; el mismo carácter separa los miles ("4 200").
- Longitud de línea de texto corrido: máximo 65 caracteres (`max-w-prose`, 65ch).
- Tamaños en `rem` para respetar el tamaño de letra del navegador; la maquetación debe sostenerse con 200 % de ampliación.

## 4. Espaciado, radios, sombras, bordes

Rejilla base de 8 px (`analisis.md`, sección 4).

| Escala | Valores |
|---|---|
| Espaciado (`--espacio-*`) | 4, 8, 12, 16, 24, 32, 48, 64 px |
| Relleno de tarjeta | 24 px (16 px en móvil) |
| Separación entre tarjetas | 16 px (móvil y tablet), 24 px (escritorio) |
| Separación entre zonas | 48 px |
| Radios | `--radio-sm` 6 px (casillas, chips de texto); `--radio-md` 10 px (botones, campos); `--radio-tarjeta` 20 px (tarjetas, diálogos; corrige los 16 px anteriores, ver `direccion-visual.md` D2); `--radio-pleno` 999 px (barras y chips de riesgo) |
| Bordes | 1 px `--color-borde-suave` en tarjetas; 1 px `--color-borde` en controles; 2 px `--color-foco` en foco |
| Sombras | Tarjeta: `0 1px 3px rgb(0 0 0 / 6%)`. Diálogo: `0 8px 24px rgb(0 0 0 / 12%)`. Ninguna otra. En modo oscuro: sin sombra, solo borde |

Casilla: componente Checkbox de shadcn/ui, 24 px, radio 6 px, borde `--color-borde`.

Sin vidrio translúcido, sin desenfoque de fondo salvo la capa tras el diálogo (negro al 50 %, sin blur).

## 5. Layout

- Una sola página sin router (ADR 0011, decisión 6). Contenedor centrado, anchura máxima 1120 px, margen lateral 16 px (móvil), 24 px (tablet), 32 px (escritorio).
- Rejilla de 12 columnas con separación de 16/24 px.
- Orden vertical de las zonas: **Dashboard**, **Recomendaciones**, **Cuarentena**. Un menú de anclas fijo arriba (3 enlaces con texto: "Estado", "Qué liberar", "Cuarentena") lleva a cada zona; el foco se mueve al título de la zona al activarlo.

| Punto de corte | Anchura | Comportamiento |
|---|---|---|
| Móvil | < 640 px | 1 columna. Tarjetas apiladas. Menú de anclas con scroll horizontal. Acción principal ("Mover a cuarentena") en barra inferior fija de 64 px cuando hay elementos marcados |
| Tablet | 640 a 1023 px | 2 columnas para tarjetas de métrica; lista de recomendaciones a ancho completo |
| Escritorio | ≥ 1024 px | Tarjetas de métrica en 4 columnas (3 de 12 cada una); recomendaciones y cuarentena a ancho completo hasta 1120 px |

### Zonas

| Zona | Contenido | Datos (especificación frontend, sección 5) |
|---|---|---|
| Dashboard | Frase de estado general; 4 tarjetas de métrica (Procesador, Memoria, Disco, Programas en marcha); barras de "Qué ocupa más"; botón "Analizar" | stream y snapshot |
| Recomendaciones | Lista con casilla, riesgo, descripción de una frase, espacio a liberar y "Ver detalle"; resumen "Seleccionaste 3 · 4,2 GB"; botón "Mover a cuarentena" | `recomendaciones[]` |
| Cuarentena | Lista de elementos con tamaño y fecha; botón "Restaurar" por fila; total en GB | `GET /api/v1/quarantine`, `POST /api/v1/restore` |

## 6. Componentes

Base shadcn/ui (Dialog, Button, Card, Checkbox, Alert, Toast/Sonner, Progress como referencia, Skeleton). Todos usan los tokens de la sección 2. Estados comunes: **foco** = anillo 2 px `--color-foco` con separación 2 px, siempre visible con teclado (`:focus-visible`); **deshabilitado** = opacidad 100 % del texto pero color `--color-texto-secundario`, borde punteado y `aria-disabled`, el texto deshabilitado mantiene ≥ 4,5:1 siempre y va con una explicación al lado ("Marca al menos una recomendación"); **error** = borde 2 px `--color-peligro` + icono + texto.

### 6.1 Tarjeta de métrica
- **Uso:** una métrica por tarjeta (Procesador, Memoria, Disco, Programas en marcha).
- **Estructura:** título 18 px; frase de estado 16 px; cifra 40 px con unidad; barra de uso (6.2); texto de comparación en 14 px. Comparación con el total del equipo ("de 16 GB en total"). No se compara con días anteriores porque no hay historial.
- **Variantes:** normal; con aviso (la frase de estado cambia y se añade chip de riesgo/estado con icono y palabra); cargando (6.9).
- **Estados:** normal (superficie, borde suave, sombra de tarjeta); foco (solo si la tarjeta es interactiva: enlaza a "Ver detalle"; anillo de foco alrededor de toda la tarjeta); deshabilitado: no aplica (sin datos se usa estado vacío); error (6.4, dentro de la tarjeta).
- Mínimo 160 px de alto, mismo alto en la fila.

### 6.2 Barra de uso
- **Uso:** porcentaje de CPU, RAM, disco, y filas de "Qué ocupa más".
- **Medidas:** alto 10 px, extremos 999 px, pista `--color-pista`, relleno `--color-acento` (o color de riesgo si la barra mide riesgo).
- **Texto:** etiqueta a la izquierda y valor a la derecha, 14 px, fuera de la barra. Ejemplo: "Fotos y vídeos · 38 GB".
- **Estados:** normal; sobre 85 % de uso: se añade palabra "Casi lleno" con icono de aviso (no solo cambio de color); foco: no es interactiva; si la fila lo es, anillo en la fila.
- **Accesibilidad:** `role="progressbar"` con `aria-valuenow`, `aria-valuemin`, `aria-valuemax` y `aria-label` con nombre y valor ("Disco, 80 por ciento usado").

### 6.3 Lista de recomendaciones con casilla
- **Uso:** zona Recomendaciones; una fila por recomendación (patrón de tabla de `ui/docs/referencias/ref-02.png`).
- **Fila:** casilla 24 px dentro de un área táctil de 44 px; chip de riesgo (sección 8); descripción en una frase; espacio a liberar ("Libera 1,2 GB"); botón de texto "Ver detalle".
- **Variantes:** fila normal, fila seleccionada (fondo `#EFF4FF` y `box-shadow: inset 0 0 0 1px #1D4ED8`, sin borde izquierdo grueso; ver `direccion-visual.md` D10), fila con riesgo alto (casilla desmarcada por defecto y texto "Revisa antes de elegir").
- **Estados:** normal; foco (anillo en la casilla y en "Ver detalle"); deshabilitado (recomendación ya movida: texto "Ya está en cuarentena", casilla con `disabled` (o `aria-disabled` con bloqueo del cambio en el manejador) y texto visible "Ya está en cuarentena"); error (la fila muestra el aviso 6.4 con el resultado de ese elemento).
- **Barra de acción:** contador "Seleccionaste N · X GB" y botón "Mover a cuarentena", deshabilitado con 0 marcados y con texto de ayuda. Sin casilla "seleccionar todo" en la etapa 1; sin botón "Limpiar todo".

### 6.4 Aviso de error
- **Uso:** error de red, error de un elemento al aplicar, código del mapa fijo (especificación frontend, sección 7).
- **Estructura:** icono + título de una frase + qué pasó en lenguaje simple + qué hacer + botón ("Reintentar").
- **Variantes:** en línea (dentro de tarjeta o fila), de zona (ocupa la zona), flotante: Toast solo para avisos que no son error: 8 s, con botón de cerrar, `role="status"`. Los errores nunca se cierran solos.
- **Estados:** normal (borde 2 px `--color-peligro`, fondo `--color-superficie`); foco (botón con anillo; el aviso de zona recibe el foco al aparecer, `role="alert"`); deshabilitado: no aplica; error: es el propio estado.
- Un error en un elemento no oculta los demás resultados (especificación frontend, sección 6).

### 6.5 Diálogo de aprobación
- **Uso:** tras `POST /api/v1/plan`, antes de `POST /api/v1/apply`.
- **Contenido:** título "Esto se moverá a cuarentena"; resumen "N elementos · X GB"; lista exacta con nombre legible, tamaño, acción, destino y riesgo (la ruta técnica va en una línea de 14 px secundaria bajo el nombre); frase "No se borra nada. Puedes restaurarlo desde Cuarentena."; consecuencias por elemento si existen.
- **Botones:** "Cancelar" (secundario, a la izquierda) y "Mover a cuarentena" (principal, a la derecha). Alto 44 px, separación 12 px. Sin botón X. Las salidas son "Cancelar", Esc y clic fuera.
- **Foco:** al abrir, foco inicial en **Cancelar**. Foco atrapado dentro del diálogo; al cerrar, vuelve al botón que lo abrió. `role="dialog"`, `aria-modal`, `aria-labelledby` (título), `aria-describedby` (resumen).
- **Lista larga:** altura máxima 50 vh con scroll interno; el resumen y los botones permanecen visibles.
- **Estados:** normal; foco (anillo en el botón activo); deshabilitado (mientras se aplica, ambos botones con `aria-disabled` y texto "Moviendo…"); error (resultado por elemento `ok` o `error`, con icono y palabra, sin cerrar el diálogo hasta que la persona pulse "Entendido").
- Ancho 560 px en escritorio, 100 % menos 32 px en móvil.

### 6.6 Estado de sesión caducada
- **Uso:** respuesta 401; ocupa toda la página, sin reintento automático (especificación frontend, sección 4).
- **Contenido:** icono de candado, título "La sesión terminó", texto "Vuelve a abrir el panel desde la terminal" y, debajo, el comando en un bloque de 14 px con botón "Copiar comando".
- **Variantes:** una. **Estados:** foco (el título recibe el foco al aparecer, `tabindex="-1"`); botón copiar con foco visible; deshabilitado y error: no aplican.

### 6.7 Estado vacío
- **Uso:** sin recomendaciones, cuarentena vacía, sin datos todavía.
- **Contenido:** icono de contorno 20 px en círculo de 40 px, frase de una línea ("No hay nada que liberar ahora") y una acción si existe ("Analizar de nuevo"). Sin ilustraciones.
- **Variantes:** neutro y "todo bien" (icono de check, texto "Tu equipo está en buen estado").
- **Estados:** normal; foco en la acción; deshabilitado y error: no aplican.

### 6.8 Estado de carga
- **Uso:** primer snapshot y análisis en curso.
- **Forma:** esqueleto (Skeleton) con la misma altura que el contenido final, sin brillo animado; texto visible "Midiendo tu equipo…" con `role="status"` y `aria-live="polite"`. Para "Analizar": botón con texto "Analizando…" y barra de progreso solo si el núcleo informa avance real; si no, sin porcentaje inventado.
- **Estados:** normal; error (pasa a 6.4 tras 10 s sin respuesta); foco y deshabilitado: el botón "Analizar" queda `aria-disabled` mientras analiza.

### 6.9 Botones
- Principal (`--color-acento`, texto `--color-acento-texto`), secundario (borde `--color-borde`, texto `--color-texto`), texto/enlace. Alto 44 px, relleno horizontal 16 px, radio 10 px, texto 16 px peso 500. Icono opcional de 20 px a la izquierda, siempre con texto.
- Principal deshabilitado: fondo `--color-superficie`, borde 1 px punteado `--color-borde`, texto `--color-texto-secundario` (7,56:1 claro / 6,64:1 oscuro).

## 7. Gráficas

- **Solo barras horizontales** (la barra de uso 6.2 y la lista "Qué ocupa más", modelo de `ui/docs/referencias/ref-05.png`). Prohibidos: donut, círculo, área, línea, puntos, medidor de arco (ref-02, ref-08, ref-10, ref-11).
- Cada barra tiene etiqueta (izquierda) y valor con unidad (derecha) escritos en texto de 14 px, siempre visibles; nunca solo en tooltip.
- Relleno de un solo color sólido: `--color-acento`. Se resalta una barra (la mayor) con `--color-acento` y el resto con `#6B7280` (3,90:1 contra la pista `#E5E7EB`); sin degradados, rayados, sombras ni efecto 3D (ref-05, ref-07).
- Máximo 6 barras visibles; el resto va tras "Ver todo".
- Orden descendente por valor. Eje sin números: el valor está en la fila.
- Alternativa textual: cada gráfica va con una tabla accesible (`<table>` visible o con clase solo-lectores) o lista equivalente.
- Sin animación de llenado (sección 9).
- Contraste de relleno contra pista: el relleno `#1D4ED8` contra `#E5E7EB` es 5,41:1 (≥ 3:1). Oscuro: `#7AA2FF` sobre `#3F3F46` 4,20:1; barras atenuadas `#A1A1AA` sobre `#3F3F46` 4,07:1. Claro: `#6B7280` sobre `#E5E7EB` 3,90:1.

## 8. Riesgo

Siempre color + palabra + icono. Nunca solo color (WCAG 1.4.1; donut de ref-02 como contraejemplo).

| Nivel | Palabra | Icono (Lucide, contorno 20 px, trazo 1,75) | Token de color | Frase de ejemplo |
|---|---|---|---|---|
| Bajo | "Seguro" | `shield-check` | `--color-riesgo-bajo` | "Seguro: archivos temporales que el programa vuelve a crear" |
| Medio | "Revisar" | `triangle-alert` | `--color-riesgo-medio` | "Revisar: puede que lo vuelvas a necesitar" |
| Alto | "Arriesgado" | `octagon-alert` | `--color-riesgo-alto` | "Arriesgado: podría afectar a un programa" |

- Forma del chip: píldora 999 px, borde 1 px del color de riesgo, fondo `--color-superficie`, icono + palabra en 14 px peso 600 en el color de riesgo (7,13:1, 7,09:1 y 6,47:1 en modo claro).
- Iconos distintos por forma (escudo, triángulo, octágono) para distinguirse sin color.
- Las filas de Recomendaciones y del diálogo se ordenan por riesgo (alto, medio, bajo) y, dentro de cada nivel, por espacio a liberar de mayor a menor.
- En el diálogo 6.5 el chip va por cada elemento; en la barra de acción se muestra el nivel más alto de los marcados.
- Los iconos llevan `aria-hidden`; la palabra ya es el nombre accesible.

## 9. Movimiento

- Mínimo: solo transiciones de 150 ms `ease-out` en color de fondo, borde y opacidad (foco, hover, diálogo que aparece con opacidad).
- Sin animaciones de entrada de tarjetas, sin parallax, sin contadores que suban, sin llenado progresivo de barras, sin brillo en esqueletos.
- Con `prefers-reduced-motion: reduce`: todas las transiciones a 0 ms y el diálogo aparece sin desvanecer.
- La actualización en vivo (stream) cambia los números sin transición; se anuncia a lectores de pantalla solo al cambiar de estado general ("Tu disco está casi lleno"), no en cada lectura, con `aria-live="polite"`.

## 10. Textos

**Tono:** segunda persona (tú), frases de máximo 20 palabras, voz activa, verbo primero en botones. Dice qué pasó, qué significa y qué hacer. Sin tecnicismos, sin tono alarmista, sin humor.

**Reglas:**
1. Una idea por frase. Números con unidad y separador español: "1,2 GB", "4 200 archivos".
2. Botones con verbo + objeto: "Mover a cuarentena", "Restaurar", "Analizar de nuevo". Nunca "Aceptar", "OK" ni "Enviar".
3. Errores: qué pasó + qué hacer ("No hay conexión con Companion. Comprueba que la ventana de Companion sigue abierta y pulsa Reintentar").
4. Se usa "cuarentena" con una explicación en su primera aparición: "Cuarentena: un lugar seguro donde se guardan los archivos para poder devolverlos".
5. Los mensajes del servidor no se muestran: se usa el mapa fijo por `codigo` en `textos/es.ts`.
6. Todos los textos viven en un solo módulo (ADR 0011, decisión 12).

**Palabras prohibidas en pantalla principal:**

| No usar | Usar |
|---|---|
| proceso | programa en marcha |
| descriptor, descriptor de archivo | archivo abierto |
| inode, inodo | (omitir; si hace falta, "archivo") |
| PID | (omitir) |
| daemon, servicio en segundo plano | programa que se ejecuta solo |
| caché | archivos temporales |
| swap, memoria virtual | memoria de apoyo en disco |
| RAM | memoria |
| CPU | procesador |
| buffer, heap, thread, hilo | (omitir) |
| ruta, path | ubicación |
| directorio | carpeta |
| montar, partición, volumen | unidad de disco |
| kernel | sistema |
| token | código de acceso |
| endpoint, API | (omitir) |
| payload, JSON, plan_id | (omitir) |
| purgar, limpiar todo | mover a cuarentena |
| eliminar, borrar | mover a cuarentena (si es el caso); "borrar" solo para negar: "No se borra nada" |
| fallo crítico, abortado | "No se pudo ..." |
| quota, I/O, throughput | (omitir) |

La ruta completa y el nombre técnico solo aparecen en "Ver detalle" y en el diálogo 6.5, en texto secundario, nunca como título.

## 11. Accesibilidad

Objetivo: WCAG 2.2 AA. Checklist verificable:

- [ ] **Foco visible:** todo control muestra anillo de 2 px `--color-foco` con separación de 2 px, contraste ≥ 3:1 contra superficie y fondo. Se verifica pulsando Tab por toda la página.
- [ ] **Orden de tabulación:** igual al orden visual: menú de anclas, Dashboard (Analizar), Recomendaciones (casillas, "Ver detalle", "Mover a cuarentena"), Cuarentena (Restaurar por fila). Sin `tabindex` positivo.
- [ ] **Enlace "Saltar al contenido"** como primer elemento enfocable.
- [ ] **Nombres accesibles:** cada botón, casilla y barra tiene nombre en español; "Ver detalle" incluye la recomendación (`aria-label="Ver detalle: Archivos temporales del navegador"`); iconos decorativos `aria-hidden`.
- [ ] **Objetivos táctiles ≥ 44 × 44 px** (casillas, botones, enlaces "Ver detalle", enlaces del menú de anclas, "Saltar al contenido", "Copiar comando" y filas interactivas), con separación ≥ 8 px entre ellos.
- [ ] **Diálogo:** foco inicial en Cancelar, foco atrapado, Esc cancela, el foco vuelve al disparador.
- [ ] **Contraste:** texto ≥ 4,5:1 y gráficos y bordes de foco ≥ 3:1 en modo claro y oscuro (tablas de la sección 2).
- [ ] **Color nunca único:** riesgo con color + palabra + icono; estado de barra con palabra.
- [ ] **Texto mínimo 14 px** y ampliación al 200 % sin pérdida de contenido ni scroll horizontal (reflujo a 320 px de ancho).
- [ ] **Anuncios:** errores con `role="alert"`; avisos y cargas con `role="status"`.
- [ ] **Movimiento:** `prefers-reduced-motion` respetado (sección 9).
- [ ] **Teclado completo:** todo el flujo (marcar, planificar, aprobar, restaurar) se hace sin ratón.
- [ ] **Idioma:** `<html lang="es">`.
- [ ] Pruebas automáticas con axe en Vitest + Testing Library y revisión manual con lector de pantalla antes de la entrega.

## 12. Qué no hacer

Anti-patrones tomados de `ui/docs/referencias/analisis.md`:

- Fondo negro de alto contraste con tarjetas de colores saturados (ref-03, ref-11).
- Gráficas sin dato legible: rayados, 3D, puntos, áreas degradadas, barras "vacías" rayadas (ref-01, ref-05, ref-08, ref-10).
- Donut o medidor de arco (ref-02, ref-11).
- Más de un color de acento o más de 3 colores además del neutro (ref-03, ref-04, ref-10, ref-11).
- Texto de 10 a 13 px o gris claro como `#B0B0B0` y `#9A9A9A` (ref-02, ref-05, ref-06).
- Degradados, vidrio translúcido y fotos de fondo (ref-05 "Insights", ref-09, ref-10).
- Texto blanco sobre amarillo, rosa o gris medio (ref-04, ref-09).
- Códigos, rutas o siglas como contenido principal (ref-03).
- Cifras sin unidad (ref-08).
- Campo de chat o IA que actúa sin pasar por `/plan` (ref-07).
- Botón "Limpiar todo", casilla "seleccionar todo" por defecto, o confirmación sin lista exacta.
- Avatares, calendarios densos y tablas de 4 o más columnas (ref-03, ref-04).
- Avisos que desaparecen solos sin poder leerse (los de error persisten hasta cerrarse).

## 13. Fuentes

| Decisión | Fuente |
|---|---|
| Fondo claro, tarjeta blanca, radio 16 px, sombra casi nula | `ui/docs/referencias/ref-01.png`, `ui/docs/referencias/ref-05.png`, `ui/docs/referencias/ref-08.png` |
| Jerarquía con dos tamaños dominantes, cifra grande | `ui/docs/referencias/ref-06.png` |
| Barras horizontales con etiqueta y valor | `ui/docs/referencias/ref-05.png`, `ui/docs/referencias/ref-01.png` (barra con porcentaje) |
| Lista de recomendaciones con riesgo, descripción y cantidad | `ui/docs/referencias/ref-02.png` |
| Una sola barra resaltada, el resto atenuado | `ui/docs/referencias/ref-07.png`, `ui/docs/referencias/ref-11.png` |
| Frase de estado en lenguaje simple | `ui/docs/referencias/ref-09.png`, `ui/docs/referencias/ref-11.png` |
| Estados en columnas con check (pendiente, cuarentena, restaurado) | `ui/docs/referencias/ref-04.png` |
| Chips de variación con flecha además de color | `ui/docs/referencias/ref-03.png` |
| Tarjeta compacta con comparación textual | `ui/docs/referencias/ref-08.png` |
| Botones con icono + texto | `ui/docs/referencias/ref-10.png` |
| Anti-patrones (sección 12) | `ui/docs/referencias/analisis.md`, secciones 1 y 3 |
| Stack, tokens claro/oscuro, shadcn/ui, solo español, aprobación con lista | `/home/aron/2027/Deskathon/docs/adr/0011-arquitectura-frontend.md` (decisiones 7, 8 y 12) |
| Zonas, foco inicial en Cancelar, errores por mapa fijo, contraste AA | `/home/aron/2027/Deskathon/docs/arquitectura/especificacion-frontend.md` (secciones 5, 6, 7 y 8) |
| Público y restricciones | `/home/aron/2027/Deskathon/ui/PRODUCT.md` |

Los contrastes de la sección 2 se calcularon con la luminancia relativa de WCAG 2.x; si cambia un valor, se recalcula antes de aprobarlo. Los hex y tamaños de `analisis.md` son aproximados; los de esta guía son los vigentes.
