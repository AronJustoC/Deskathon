# Análisis de referencias visuales

Fuente: `ui/docs/referencias/ref-01.png` a `ref-11.png`. Contexto: `ui/PRODUCT.md` (persona no técnica, entender el equipo en menos de un minuto, liberar sin miedo). Los valores hex y tamaños son aproximados, medidos a ojo sobre capturas comprimidas.

## 1. Por referencia

**ref-01 (Make, "My Organization").** Minimalista por el fondo casi blanco, las tarjetas pastel planas y un solo número grande por tarjeta ("780 / 1 000").
Sirve: número + límite + barra segmentada de uso ("72% Used"), ideal para disco y RAM. Botones en píldora claros.
No sirve: barras apiladas con rayado gris "vacío" difíciles de leer, etiquetas grises muy claras, barra lateral negra que compite.

**ref-02 (DGS, escáner de seguridad).** Mucho aire, tabla de resultados con etiqueta de severidad (High/Medium/Low) y flecha de acción por fila.
Sirve: la tabla "riesgo + descripción + cantidad + →" es casi exactamente la lista de recomendaciones; la línea de tiempo de escaneos sirve para el historial.
No sirve: el donut rojo/naranja/verde depende solo del color; la gráfica de tendencias con 3 líneas curvas es ruido para no técnicos; texto de ejes de ~10 px.

**ref-03 (Amazon PPC, oscuro).** Minimalismo solo en la forma (tarjetas redondeadas); el resto es denso.
Sirve: chips de variación (+12,98 %) con flecha además del color.
No sirve: fondo negro con tarjetas de 5 colores pastel, tablas de 4 columnas con códigos (B08NY9N3MT), demasiadas métricas por pantalla. Es el contraejemplo.

**ref-04 (Jiron, time tracker).** Navegación lateral sencilla con textos claros y blanco abundante en la zona de tablero.
Sirve: columnas de estado (Borrador / En progreso / Hecho) con check verde: patrón útil para "pendiente / en cuarentena / restaurado".
No sirve: cuatro colores saturados de categoría con degradado, avatares apilados, calendario denso; texto blanco sobre amarillo/rosa no cumple AA.

**ref-05 (Zentra, overview).** Fondo gris muy claro (#F2F2F2), tarjetas casi blancas con sombra sutil, cifras protagonistas en negro ("$41,540").
Sirve: tarjeta "Gross Volume": cifra grande, chip de variación y barras horizontales con etiqueta y valor a la derecha. Es el modelo para "qué ocupa el disco".
No sirve: tarjeta "Insights" con degradado naranja-azul y gráfica de embudo rayada con efecto 3D; grises de cabecera (#B0B0B0) bajo AA.

**ref-06 (Zentra, detalle de cabecera).** Muestra la base tipográfica: sans geométrica, título 500, cifra ~64 px peso 400, botones de icono circulares con borde fino.
Sirve: jerarquía clara con solo dos tamaños dominantes y un divisor de 1 px; selector de fechas sobrio.
No sirve: "compared to" en gris claro (#9A9A9A aprox.) sobre #F2F2F2 queda justo por debajo de AA; el rayado de la barra verde añade ruido.

**ref-07 (Zentra, gráfica de pagos).** Destaca la barra activa en azul sólido y apaga el resto (rayado, gris).
Sirve: la idea de "una sola cosa resaltada, el resto en segundo plano" y el tooltip con datos en texto.
No sirve: rayados, degradados y efecto de profundidad; el campo de chat de IA no aplica (el producto no conversa ni actúa sin `/plan`).

**ref-08 (Zentra, tarjetas pequeñas).** Una métrica por tarjeta con comparación en texto ("vs last period +320").
Sirve: tarjeta compacta: título, número, comparación textual. Gráfica de puntos con el pico marcado y etiquetado ("Peak: Wed").
No sirve: la gráfica de puntos y la escalonada rosa son decorativas para este público; el número grande no tiene unidad.

**ref-09 (hogar inteligente, gris azulado).** Saludo grande en lenguaje humano ("Hi Scarlett, Have a great day.") y estado por dispositivo ("Online", "Cooling to 25°C").
Sirve: el tono: frase corta que resume el estado y subtítulo en palabras simples ("Good Air Quality"). Un interruptor por tarjeta.
No sirve: texto blanco sobre gris medio (bajo AA), vidrio translúcido, deslizadores de color decorativos.

**ref-10 (hogar inteligente, vidrio sobre foto).** Glassmorphism sobre fotografía; no es minimalista.
Sirve: casi nada; acaso agrupar acciones en botones grandes con icono + texto ("Hot", "Cold", "Fan").
No sirve: fondo fotográfico, contraste impredecible, más de 10 colores, gráfica de área con degradado.

**ref-11 (NexHome, oscuro).** Tarjetas con iconos claros y etiqueta de estado en palabras ("Good", "Fresh & Healthy").
Sirve: medidor de arco con número central + palabra de estado; barras semanales con una barra resaltada y su valor etiquetado ("9.2 kWh").
No sirve: modo oscuro con resplandores, degradados de fondo por tarjeta, foto de habitación, 6 tonos de acento.

## 2. Patrones comunes

| Aspecto | Patrón observado |
|---|---|
| Paleta | Fondo de página #F2F2F2 a #F5F6FA; tarjeta #FFFFFF o #FAFAFA; texto principal #111111 a #1A1A1A; texto secundario #6B6B6B a #8A8A8A (los más claros, #B0B0B0, no cumplen AA); divisor #E6E6E6. Acento único azul #2F5BEA a #3B82F6 (ref-05/07/08); pasteles de fondo #EEF0FF, #E6F2F5, #FCE7EF (ref-01). Estado: verde #22A050, ámbar #F5A524, rojo #EF4444. |
| Radios | Tarjeta 16 a 24 px; contenedor exterior 32 px; botones y chips en píldora (999 px); botones de icono circulares 40 px. |
| Sombras | Muy suaves o nulas: `0 1px 2px rgb(0 0 0 / 4%)` + `0 4px 16px rgb(0 0 0 / 4%)`. La separación la da el contraste fondo/tarjeta, no la sombra. |
| Densidad | Baja: 4 a 6 tarjetas por pantalla, 1 métrica principal por tarjeta. ref-03 y ref-04 son la excepción y se leen peor. |
| Tipografía | Sans geométrica/grotesca (Inter, Geist, Manrope). Título de página 32 a 40 px peso 400–500; título de tarjeta 16 a 18 px peso 500–600; cifra protagonista 40 a 64 px peso 400–500 con números tabulares; etiqueta 13 a 14 px peso 400. |
| Espaciado | Rejilla de 8 px; relleno interno de tarjeta 20 a 24 px; separación entre tarjetas 16 a 20 px. |
| Tarjetas | Estructura repetida: título + menú (…) arriba, cifra grande, comparación o detalle abajo. Sin bordes o con borde de 1 px #ECECEC. |
| Gráficas | Barras horizontales de progreso de 8 a 10 px de alto, extremo redondeado, pista #EDEDED; barras verticales con radio 6 a 8 px; líneas de 2 px. Rellenos rayados o degradados (ref-05/07) son decorativos. |
| Iconos | Contorno (estilo Lucide), trazo 1,5 a 2 px, 18 a 20 px, en círculo neutro de 36 a 40 px. |
| Acento | Un solo color para la selección activa (pestaña "Home" en negro, barra resaltada en azul) y el resto atenuado. El color de estado se reserva para riesgo/variación y va con texto o flecha. |

## 3. Anti-patrones a evitar

- **Modo oscuro de alto contraste y resplandores** (ref-03, ref-11): negro puro con tarjetas saturadas cansa y hace que todo compita. Si hay modo oscuro, fondo #121212–#1A1A1A y tarjetas apenas más claras.
- **Gráficas decorativas sin dato** (ref-05 rayados/3D, ref-08 puntos, ref-10 área degradada, ref-01 barras "vacías" rayadas): si la persona no puede leer un número de ella, sobra.
- **Demasiados colores de categoría** (ref-03, ref-04, ref-10, ref-11): más de 3 colores además del neutro obliga a una leyenda que el público no va a leer.
- **Texto pequeño y gris claro** (ejes de 10 px en ref-02, cabeceras #B0B0B0 en ref-05): falla AA y la lectura en portátiles.
- **Degradados y vidrio que compiten con los datos** (ref-05 Insights, ref-09, ref-10, ref-11): el fondo cambia el contraste del texto en cada punto.
- **Color como único portador de significado** (donut de ref-02): falla para daltonismo; siempre añadir palabra o icono.
- **Jerga y códigos** (ref-03 "ACoS", "B08NY9N3MT"): el equivalente aquí serían rutas o PIDs en la vista principal.

## 4. Recomendación final: reglas de estilo

1. **Fondo #F4F5F7, tarjeta #FFFFFF, radio 16 px, sombra casi nula (`0 1px 3px rgb(0 0 0 / 6%)`).** Razón: patrón común en ref-01/05/08; separa zonas sin ruido visual y mantiene el contraste estable para el texto.
2. **Texto principal #111827 y secundario no más claro que #5B6472 (≈ 6:1 sobre blanco, ≈ 5,5:1 sobre #F4F5F7).** Razón: las referencias fallan justo en los grises claros; PRODUCT.md exige AA para texto secundario.
3. **Tamaño mínimo 14 px (cuerpo 16 px); cifras clave 40 a 48 px peso 500 con números tabulares y unidad siempre visible ("120 GB libres").** Razón: el usuario debe entender el estado en menos de un minuto; ref-08 muestra cifras sin unidad, aquí no.
4. **Un solo acento (azul #2563EB, texto blanco ≥ 5:1) para la acción principal y la selección; verde/ámbar/rojo solo para riesgo y siempre con palabra + icono ("Seguro", "Revisar", "Arriesgado").** Razón: evita el arcoíris de ref-03/04/11 y no depende del color (daltonismo, WCAG 1.4.1).
5. **Gráficas solo de tipo barra: barras horizontales de 10 px con pista #E5E7EB y etiqueta + valor en texto al lado (como "Online Payments $26,800" de ref-05).** Razón: es la forma más legible de "qué ocupa el disco/RAM"; sin rayados, degradados, donuts ni líneas múltiples.
6. **Una métrica por tarjeta con una frase de estado en lenguaje simple arriba ("Tu disco está casi lleno").** Razón: el tono de ref-09/ref-11 ("Good", "Fresh & Healthy") traduce el dato para quien no sabe interpretarlo.
7. **Recomendaciones como lista/tabla tipo ref-02: etiqueta de riesgo, descripción simple, espacio a liberar y casilla de selección explícita; nunca un botón "Limpiar todo".** Razón: el producto promete mostrar la lista exacta antes de tocar nada.
8. **Sin modo oscuro por defecto; si se añade, fondo #121212 y tarjetas #1C1C1E, mismos contrastes AA, sin brillos ni degradados.** Razón: el modo oscuro de alto contraste de ref-03/11 es el principal anti-patrón y PRODUCT.md exige AA en ambos modos.

Iconos: contorno estilo Lucide (incluido con shadcn/ui), 20 px, trazo 1,75, siempre acompañados de texto. Espaciado en rejilla de 8 px, relleno de tarjeta 24 px, separación 16 px.
