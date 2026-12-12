# Dirección visual v2 (estilo "Lisso", ref-12)

Aplica a `ui/src`. Fuente principal: `ui/docs/referencias/ref-12.png`. Sustituye a `ui/docs/direccion-visual.md` (v1) donde se contradigan; lo que este documento no toca (foco, superficies del navegador, `prefers-reduced-motion`, mínimo de 14 px, cifras tabulares, U+202F entre número y unidad) sigue vigente de v1. Criterios de calidad: `craft-floor.md` de Impeccable 4.3.1.

**Cómo se midió.** ref-12 es una captura de 1024 × 768 px con el diseño dentro de un marco de 920 px de ancho. Los valores se pasan a un lienzo de diseño de 1440 px multiplicando por 1,5 y redondeando a la rejilla de 4 px. Los colores se tomaron con `magick ... %[hex:p{x,y}]` sobre la captura (JPEG recomprimido: ±4 por canal). Todo lo marcado **(estimado)** se midió a ojo y debe confirmarse comparando capturas, no rediseñando.

**Contenido.** Se copia la estructura y el contenido de Lisso traducidos al español, como pide el encargo. La marca no se copia: el logotipo y el nombre "Lisso" se sustituyen por "Companion" (`textos.marca`) y el icono `layers` que ya usa la v1.

---

## 1. Fidelidad: qué se copia idéntico

### 1.1 Paleta (claro; no hay modo oscuro en v2)

| Token | Hex | Dónde | Medido en ref-12 |
|---|---|---|---|
| `tinta` | `#0A0A0A` | texto principal, píldora "Team", campana, botón "Ask AI" | `#010101`, `#060606` |
| `tinta-2` | `#52525B` | texto secundario sobre blanco (7,73:1) | (estimado, la ref usa gris más claro) |
| `etiqueta` | `#71717A` | etiquetas "When:", "Team:" sobre blanco (4,83:1) | ref ≈ `#A1A1AA`, **se oscurece** porque falla AA |
| `texto-arena` | `#57534E` | texto secundario sobre el fondo arena (5,91:1 sobre `#E9E1DD`) | (estimado) |
| `blanco` | `#FFFFFF` | barra superior, tarjetas de reunión y tarea, píldora de equipo | `#FFFFFF` |
| `riel` | `#ECECEC` | pista del selector Privado/Equipo | `#ECECEC` |
| `gris-boton` | `#ECEEF0` | botón "Join a meeting" | `#DDDFE0`–`#EBF2F2` |
| `divisor` | `#EEEEEE` | líneas dentro de tarjetas blancas | (estimado) |
| `divisor-arena` | `rgb(10 10 10 / 0.08)` | línea bajo el saludo y entre solicitudes rápidas | (estimado) |
| `amarillo` | `#F9D162` | tarjeta de actividad | `#FBD265` |
| `amarillo-2` | `#5C4510` | texto secundario sobre amarillo (6,19:1), tintado del tono, no gris | (estimado) |
| `amarillo-chip` | `#F8D463` | chip "Task", estrella del botón IA | `#F8D463` |
| `violeta` | `#5458D4` | chips "Statistic" y "Voice Tasks", texto blanco (5,64:1) | ref `#6C6EDD` (4,28:1, **se oscurece**) |
| `violeta-onda` | `#6C6EDD` | barras de la onda de voz (decorativas) | `#6C6EDD`, `#8993DF` |
| `verde` | `#2A845A` | chip "Meeting", texto blanco (4,62:1) | ref `#60B68D` (2,45:1, **se oscurece**) |
| `rojo` | `#D63A2F` | chip "High Priority", texto blanco (4,66:1) | ref `#F1554A` (3,42:1, **se oscurece**) |
| `selector-proyecto` | `#DDD0CB` | píldora del selector de proyecto | `#DCCFCB` |
| `naranja` | `#F97316` | icono de "Quick requests" | (estimado) |
| `avatar-usuario` | `#5458D4` | círculo del avatar grande | `#747ADC` |

Tres chips de la ref tienen texto blanco con contraste insuficiente. Se oscurece el fondo y se mantiene el texto blanco; el tono sigue siendo verde, rojo y violeta. Es la única desviación de color.

### 1.2 Forma

| Elemento | Radio | Borde | Sombra |
|---|---|---|---|
| Barra superior | 20 px | ninguno | `0 1px 2px rgb(60 40 30 / 0.05), 0 8px 24px rgb(60 40 30 / 0.06)` (estimado) |
| Tarjeta blanca (reunión) | 24 px | ninguno | `0 1px 2px rgb(60 40 30 / 0.04), 0 12px 32px rgb(60 40 30 / 0.08)` (estimado) |
| Tarjeta destacada rotada (tarea) | 24 px | ninguno | `0 2px 4px rgb(60 40 30 / 0.06), 0 24px 48px rgb(60 40 30 / 0.16)` (estimado) |
| Tarjeta amarilla | 24 px | ninguno | ninguna (plana, como en la ref) |
| Tarjeta de voz | 24 px | `1px solid rgb(255 255 255 / 0.6)` | ninguna; fondo `rgb(255 255 255 / 0.5)` |
| Píldoras (chips, botones, selectores, pestañas) | 999 px | ninguno | ninguna |
| Botón circular blanco (lápiz/info, micrófono) | 50 % | ninguno | `0 4px 12px rgb(60 40 30 / 0.12)` (estimado) |

Sin bordes de color, sin `border-left`, sin halos sin desplazamiento.

### 1.3 Tipografía

Familia: Geist Variable (ya instalada, v1 D9). La ref usa una grotesca de pesos ligeros; Geist es lo más cercano sin añadir dependencias.

| Rol | Tamaño | Peso | Interlineado | Tracking | Medido |
|---|---|---|---|---|---|
| Cifra de productividad "85 %" | 96 px (6rem) | 400 | 0,9 | -0,04em | ref ≈ 130 px; **se limita a 6rem** (tope del craft-floor) |
| Saludo "¡Hola, Marco!" | 44 px | 400 | 1,1 | -0,03em | cap 22 px en la captura |
| Título de tarjeta ("Reunión semanal de estrategia") | 22 px | 400 | 1,25 | -0,01em | |
| "Solicitudes rápidas", texto de voz | 22 px / 24 px | 400 | 1,15 | -0,02em | |
| "Tareas de hoy" | 20 px | 500 | 1,2 | -0,01em | |
| Cifras de actividad "26 h" | 36 px | 500 | 1 | -0,03em | `tabular-nums` |
| Valores en tarjeta ("Hoy, 10:00") | 15 px | 400 | 1,4 | 0 | |
| Pestañas, botones, cuerpo de solicitudes | 15 px | 400 (500 activa) | 1,35 | 0 | |
| Etiquetas ("Cuándo:"), chips, "+7", "Equipo:" | 14 px | 400 (chips 500) | 1,2 | 0 | |
| Nombre de proyecto / subtítulo | 16 px / 14 px | 500 / 400 | 1,25 | 0 | |

Ninguna pieza baja de 14 px (la ref usa 10–11 px en etiquetas; se sube).

### 1.4 Espaciado (lienzo de 1440 px)

- Relleno interior de tarjeta blanca: 24 px. Tarjeta amarilla y de voz: 20 px arriba/laterales, 28 px abajo (deja sitio al botón circular).
- Separación cabecera–divisor–cuerpo dentro de tarjeta: 16 px; entre divisor y pie: 16 px.
- Entre tarjetas de la columna central: 24 px (la rotada invade 8 px de la siguiente; se permite).
- Columna izquierda: selector → cifra 64 px; cifra → etiqueta 8 px; etiqueta → tarjeta amarilla 24 px.
- Columna derecha: cabecera → primera fila 16 px; filas 56–60 px de alto con 12 px de relleno vertical; lista → tarjeta de voz 40 px.

### 1.5 Piezas firmadas de la ref (copiar tal cual)

- **Chip de color**: alto 24 px, relleno horizontal 10 px, radio 999 px, 14 px/500, texto blanco salvo el amarillo (`#3D2E00`, 9,18:1). Con icono: 14 px, gap 4 px (llama en "Prioridad alta").
- **Píldora gris de acción** ("Unirse a la reunión"): alto 40 px, relleno 0 18 px, `#ECEEF0`, texto `#0A0A0A` 15 px/400.
- **Píldora negra de acción** ("Empezar con IA"): alto 44 px, relleno 0 20 px, `#0A0A0A`, texto blanco 15 px/500, icono `sparkle` 16 px relleno `#F8D463` a la izquierda, gap 8 px.
- **Avatares apilados**: círculos de 28 px (en tarjetas) o 32 px (cabecera), anillo `2px solid #FFFFFF`, solape `-8px`, iniciales 12/13 px/600 sobre pastel; el contador "+7" es un círculo del mismo tamaño, fondo `#F4F4F5`, 13 px/500. Las fotos 3D (memoji) se sustituyen por iniciales: no hay imágenes propias.
- **Icono en círculo**: círculo blanco de 44 px con icono de 20 px (proyecto: `fan` en `#E9B949`; solicitudes rápidas: círculo de 32 px con `flower` en `#F97316`).
- **Botón circular que muerde el borde**: círculo blanco de 44 px centrado en horizontal y desplazado `translate-y-1/2` sobre el borde inferior de la tarjeta amarilla y de la de voz.
- **Barra de navegación en píldora blanca**: ancho completo del contenedor, alto 64 px, radio 20 px, relleno 0 12 px 0 20 px.
- **Selector Privado/Equipo**: riel `#ECECEC` de 44 px de alto, relleno 4 px; segmentos de 36 px, relleno 0 18 px, 15 px; activo `#0A0A0A` texto blanco, inactivo transparente texto `#52525B`.
- **Fondo arena con nubes**: ver §2.

### 1.6 Descartes (y por qué)

| De ref-12 | Decisión | Motivo |
|---|---|---|
| Marco blanco redondeado y fondo gris `#92959B` alrededor | fuera | presentación de Dribbble, no producto (igual que v1 D12) |
| Marca "Lisso" y su logotipo | "Companion" + `layers` | no se copia una marca ajena |
| Foto de duna y nubes | gradiente CSS (§2) | no tenemos derechos sobre la foto |
| Avión de papel junto a la tarjeta rotada | fuera | decoración sin función |
| Memojis 3D | iniciales en círculo | no hay imágenes; las iniciales se leen igual |
| "Performers", "Sync Calls", "Statistic", "Gantt chart" | "Responsables", "Llamadas", "Resumen", sin Gantt | jerga; un usuario no técnico no sabe qué es un Gantt |
| Lápiz sobre la tarjeta amarilla | círculo con icono `info` que abre una explicación | un lápiz que no edita nada es un control muerto |
| Micrófono que "escucha" y onda animada | onda estática; el micrófono explica que el dictado aún no está | no se simula una grabación (sin temporizadores falsos) |
| Etiquetas grises de 10–11 px | 14 px `#71717A` | contraste y tamaño mínimos |
| Cifra de ~130 px | 96 px | tope de 6rem del craft-floor |
| Pestaña activa solo en negrita | se mantiene (texto `#0A0A0A` 500 frente a `#52525B` 400) + `aria-current` | es lo que muestra la ref; la diferencia de peso y color basta y no depende solo del color |

La cifra grande con etiqueta pequeña es la plantilla "hero-metric" que el craft-floor desaconseja por defecto; aquí la justifica el encargo (copiar ref-12) y es la única de la página.

---

## 2. Fondo

**La ref usa una foto (duna de arena y nubes). No podemos usarla. El fondo es CSS puro, en tres capas, que reproduce los tonos.** Lo pinta `FondoPagina` en un `div` fijo detrás de todo (`fixed inset-0 -z-10`, `aria-hidden`), para que la duna quede siempre en la parte baja de la ventana y no se desplace con el contenido.

```css
background:
  /* 1. Nube: bruma blanca detrás de la columna central y la derecha */
  radial-gradient(70% 45% at 58% 68%, rgb(255 255 255 / 0.85) 0%, rgb(255 255 255 / 0.55) 35%, rgb(255 255 255 / 0) 70%),
  /* 2. Duna: cresta diagonal en la esquina inferior izquierda */
  linear-gradient(158deg, rgb(0 0 0 / 0) 0%, rgb(0 0 0 / 0) 64%, #CDB6A9 64.4%, #B79D90 78%, #A88E81 100%),
  /* 3. Base: cielo arena, de rosado grisáceo arriba a casi blanco abajo */
  linear-gradient(180deg, #E7E0DB 0%, #EDE6E3 40%, #F2EDEC 70%, #F6F2F1 100%);
```

- Tonos medidos: cielo `#E7E1DC`–`#EEE7E5`, bruma `#F1ECEE`–`#F8F4F0`, duna `#8D7164`–`#A8938A`. La duna se aclara a `#A88E81` como más oscuro (estimado) para que el texto `#0A0A0A` que caiga encima mantenga más de 4,5:1.
- Por debajo de 768 px la cresta empieza en el 74 % (`#CDB6A9 74.4%`) para que no quede bajo el texto.
- Prohibido: imagen, `backdrop-filter`, ruido SVG, animación.

---

## 3. Estructura de página

```
┌───────────────────────── BarraNavegacion (píldora blanca, sticky top 16) ──────────────────────────┐
│ [■ Companion]        Panel   Tareas   Productividad   Análisis IA        [Privado|Equipo]  (🔔)    │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
 (MA) ¡Hola, Marco!                 Tareas de hoy                                 Equipo: (●●●+9)      ← Saludo
 ─────────────────────────────────────────────────────────────────────────────────────────────────────
 #productividad            #tareas                                  #analisis
 [SelectorProyecto]        [TarjetaReunion]                         [SolicitudesRapidas]
 85 %                      [TarjetaTarea  ↺ -3°]                    [TarjetaVoz]
 Productividad de hoy      [TarjetaReunion]                               (mic)
 [TarjetaActividad]
        (i)
```

- Contenedor: `max-w-[1392px] mx-auto px-4 sm:px-6 xl:px-12`. Barra superior a 16 px del borde (`sticky top-4 z-40`).
- Saludo: 40 px bajo la barra; divisor de 1 px `rgb(10 10 10 / 0.08)` 24 px bajo el saludo; rejilla principal 40 px bajo el divisor.
- **Escritorio (≥ 1280 px)**: `grid grid-cols-[312px_minmax(0,1fr)_336px] gap-x-[clamp(32px,6vw,96px)]`, áreas `"izq centro der"`. La columna central se limita a `max-w-[456px] justify-self-center w-full`. El Saludo usa la misma plantilla de columnas para que "Tareas de hoy" quede encima de la columna central.
- **Tablet (768–1279 px)**: `grid-cols-2 gap-8`, áreas `"izq centro" "der centro"`. Sin rotación. "Tareas de hoy" pasa a ser el `h2` visible de la columna central.
- **Móvil (< 768 px)**: una columna, `gap-8`, orden izq, centro, der. Cifra 72 px. Saludo 32 px. Las pestañas pasan a una segunda fila con scroll horizontal; el selector Privado/Equipo y la campana se quedan en la primera.
- **Pestañas** = anclas a zonas reales: Panel → `#panel` (inicio), Tareas → `#tareas`, Productividad → `#productividad`, Análisis IA → `#analisis`. Activa por `IntersectionObserver` como en v1 (`rootMargin: "-40% 0px -55% 0px"`). Aspecto como en la ref: dentro de la píldora blanca de la barra, sin contenedor propio; activa texto `#0A0A0A` 500, inactiva `#52525B` 400.
- La tarjeta rotada (tarea) lleva `rotate-[-3deg]` (estimado: -2,5° a -3,5°) solo en `xl:`; las demás van rectas.

---

## 4. Catálogo de componentes

Todos en `src/components/lisso/`. Un componente por subagente. Ningún componente importa a otro: la composición se hace con props de tipo `ReactNode` (`slot`) y la monta App. Datos y textos llegan por props desde App (los subagentes los leen de `src/datos/ejemplo.ts` y `src/textos/es.ts` solo para conocer la forma).

### 4.0 Preparación (la hace el orquestador ANTES de lanzar subagentes)

Añadir a `src/datos/ejemplo.ts`:

```ts
export interface Persona { id: string; nombre: string; iniciales: string; color: string }
export interface Dato { etiqueta: string; valor: string }
export interface Reunion { id: string; titulo: string; cuando: string; equipo: string; aviso: string; asistentes: Persona[]; mas: number }
export interface Tarea { id: string; titulo: string; tema: string; descripcion: string; fechaLimite: string; prioridadAlta: boolean; responsables: Persona[] }
export interface Actividad { valor: number; unidad: string; etiqueta: string }

const p = (id: string, nombre: string, iniciales: string, color: string): Persona => ({ id, nombre, iniciales, color })
export const usuario = p("marco", "Marco", "MA", "#5458D4")
export const personas = [p("lucia", "Lucía", "LU", "#FDE68A"), p("diego", "Diego", "DI", "#BFDBFE"), p("ana", "Ana", "AN", "#FBCFE8")]
export const equipoExtra = 9
export const proyecto = { nombre: "Proyecto VinteX", area: "Diseño y desarrollo" }
export const proyectos = [proyecto, { nombre: "Web de la tienda", area: "Diseño" }, { nombre: "App interna", area: "Desarrollo" }]
export const productividadHoy = 85
export const actividad: Actividad[] = [
  { valor: 26, unidad: "h", etiqueta: "Llamadas" },
  { valor: 11, unidad: "h", etiqueta: "Talleres" },
  { valor: 6, unidad: "h", etiqueta: "Revisiones" },
]
export const reuniones: Reunion[] = [
  { id: "estrategia", titulo: "Reunión semanal de estrategia", cuando: "Hoy, 10:00", equipo: "Marketing y crecimiento", aviso: "15 min", asistentes: personas, mas: 7 },
  { id: "equipo", titulo: "Reunión del equipo VinteX", cuando: "Vie, 17:30", equipo: "Ventas e IA", aviso: "10 min", asistentes: personas.slice(0, 2), mas: 3 },
]
export const tareaDestacada: Tarea = {
  id: "revision", titulo: "Revisión de diseño", tema: "Web de VinteX",
  descripcion: "Revisar el diseño de la página principal", fechaLimite: "22 mar",
  prioridadAlta: true, responsables: personas.slice(0, 2),
}
export const solicitudes = [
  "Resume la última llamada y destaca los temas principales",
  "Crea un PDF con las tareas terminadas esta semana",
  "Ordena mis tareas de la semana por fecha límite",
]
```

Añadir a `src/textos/es.ts` dentro de `textos` y cambiar `marca` si hiciera falta (se mantiene "Companion"):

```ts
lisso: {
  nav: { panel: "Panel", tareas: "Tareas", productividad: "Productividad", analisis: "Análisis IA", zonas: "Zonas de la página" },
  vista: { grupo: "Vista", privado: "Privado", equipo: "Equipo" },
  avisos: { boton: "Avisos", vacio: "No tienes avisos nuevos" },
  saludo: (n: string) => `¡Hola, ${n}!`,
  tareasHoy: "Tareas de hoy",
  equipo: "Equipo:",
  masPersonas: (n: number) => `y ${n} personas más`,
  proyecto: { cambiar: "Cambiar de proyecto" },
  productividad: "Productividad de hoy",
  actividad: { titulo: "Actividad del proyecto", chip: "Resumen", info: "Cómo se calcula", explicacion: "Horas de esta semana sumando tus reuniones, talleres y revisiones." },
  reunion: { chip: "Reunión", cuando: "Cuándo:", equipo: "Equipo:", aviso: "Aviso:", pregunta: "¿Te unes?", unirse: "Unirse a la reunión", dentro: "Ya estás dentro" },
  tarea: { chip: "Tarea", prioridad: "Prioridad alta", tema: "Tema:", descripcion: "Descripción:", fecha: "Fecha límite:", responsables: "Responsables:", ia: "Empezar con IA" },
  solicitudes: { titulo: "Solicitudes rápidas", nueva: "Nueva tarea", pedir: (t: string) => `Pedir: ${t}` },
  voz: { chip: "Tareas por voz", frase: "Dile algo a Companion", mic: "Dictar una tarea", micAviso: "El dictado llegará pronto. Por ahora, elige una solicitud rápida.", ultimo: (t: string) => `Último pedido: ${t}` },
},
```

### 4.1 FondoPagina — `src/components/lisso/FondoPagina.tsx`

- Props: ninguna.
- Estructura: `<div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10" style={{ background: ... }} />` con las tres capas de §2; la variante móvil vía clase `max-md:` sobre una variable CSS o dos `div` con `md:hidden` / `max-md:hidden`.
- Estados: no interactivo.
- Aceptación: captura de página completa a 1440 × 900 sin contenido encima: cielo arena arriba, bruma clara al centro-derecha, cresta de duna abajo a la izquierda; ninguna banda dura salvo el filo de la cresta. Sin peticiones de red de imágenes.

### 4.2 BarraNavegacion — `src/components/lisso/BarraNavegacion.tsx`

- Props: `{ marca: string; pestanas: { id: string; texto: string }[]; acciones: ReactNode }`.
- Ejemplo: marca "Companion"; pestañas Panel/Tareas/Productividad/Análisis IA con ids `panel|tareas|productividad|analisis`.
- Estructura: `header.sticky.top-4.z-40 > nav[aria-label=zonas] (h-16 rounded-[20px] bg-white sombra §1.2 flex items-center justify-between pl-5 pr-3)`: izquierda `p` con icono `layers` 24 px + marca 22 px/500 tracking -0,02em; centro `ul.flex.gap-2` de `a` (alto 44 px, `px-4`, 15 px); derecha `acciones` + campana.
- Campana: botón 44 × 44 px, círculo `#0A0A0A`, icono `bell` 20 px blanco, `aria-label="Avisos"`, `popovertarget="avisos"`; popover nativo `#avisos` (blanco, radio 16 px, relleno 16 px, sombra de tarjeta, 15 px) con "No tienes avisos nuevos".
- Estados: pestaña inactiva `#52525B`/400; hover `#0A0A0A`; activa `#0A0A0A`/500 y `aria-current="location"`; foco anillo 2 px `#1D4ED8` offset 2 px (v1). Campana hover `#27272A`.
- Móvil: `flex-wrap`, el `ul` pasa a `order-3 w-full overflow-x-auto` bajo la marca; la barra crece a alto automático con relleno 8 px.
- Aceptación: a 1440 px la barra es una píldora blanca de 64 px, las 4 pestañas centradas, "Panel" en negro más grueso, a la derecha el selector y un círculo negro con campana. Al hacer clic en "Tareas" la página baja a las tarjetas y la pestaña cambia. Consola sin errores.

### 4.3 SelectorPrivadoEquipo — `src/components/lisso/SelectorPrivadoEquipo.tsx`

- Props: `{ valor: "privado" | "equipo"; onCambiar: (v: "privado" | "equipo") => void }`.
- Estructura: `div[role=radiogroup][aria-label=Vista]` riel `#ECECEC` h-11 p-1 rounded-full flex; dos `button[role=radio][aria-checked]` h-9 px-[18px] rounded-full 15 px. Flechas izquierda/derecha mueven la selección.
- Estados: activo `#0A0A0A` + texto blanco; inactivo transparente `#52525B`; hover inactivo texto `#0A0A0A`; foco anillo v1. Transición de fondo 150 ms ease-out.
- Ejemplo: valor inicial "equipo" (como la ref).
- Aceptación: captura del recorte: riel gris claro con "Privado" en gris y "Equipo" en píldora negra; al pulsar "Privado" se invierte. En App, "Privado" oculta la píldora de equipo del Saludo.

### 4.4 Saludo — `src/components/lisso/Saludo.tsx`

- Props: `{ persona: Persona; texto: string; centro: string; derecha?: ReactNode }`.
- Ejemplo: `usuario`, "¡Hola, Marco!", "Tareas de hoy", derecha = `EquipoAvatares`.
- Estructura: `section#panel` con `div` en la plantilla de columnas de escritorio (§3), `items-center`, `min-h-16`: izquierda avatar 52 px (fondo `persona.color`, iniciales 18 px/600 blancas) + `h1` 44 px/400 -0,03em, gap 16 px; centro `p[aria-hidden]` 20 px/500 visible solo en `xl:`; derecha `flex items-center gap-3` con "Equipo:" 14 px `#57534E` + slot. Debajo `hr` 1 px `rgb(10 10 10 / 0.08)`, `mt-6`.
- Móvil: el `h1` baja a 32 px; la derecha pasa debajo, alineada a la izquierda.
- Estados: no interactivo.
- Aceptación: el saludo mide ≈ 44 px de alto de letra, está alineado verticalmente con "Tareas de hoy" y con la píldora de equipo; la línea divisoria cruza todo el ancho del contenedor.

### 4.5 EquipoAvatares — `src/components/lisso/EquipoAvatares.tsx`

- Props: `{ personas: Persona[]; mas: number; tamano: "sm" | "md"; conFondo?: boolean }` (sm = 28 px, md = 32 px).
- Ejemplo: cabecera `personas`, `mas=9`, `md`, `conFondo`; tarjetas `sm` sin fondo.
- Estructura: `ul[aria-label="Lucía, Diego, Ana y 9 personas más"]`; `li` círculos con anillo blanco 2 px y `-ml-2` desde el segundo; último `li` "+9" en `#F4F4F5`. Con `conFondo`: píldora blanca `h-11 px-1.5 rounded-full`. Cada avatar lleva `title={nombre}`.
- Estados: no interactivo.
- Aceptación: tres círculos solapados 8 px con anillo blanco y un "+9" al final, dentro de una píldora blanca en la cabecera; en las tarjetas, sin píldora.

### 4.6 SelectorProyecto — `src/components/lisso/SelectorProyecto.tsx`

- Props: `{ proyectos: { nombre: string; area: string }[]; valor: number; onCambiar: (i: number) => void }`.
- Estructura: `<select>` nativo invisible (`absolute inset-0 opacity-0`) encima de una píldora visual: `h-16 rounded-full bg-[#DDD0CB] pl-2 pr-5 flex items-center gap-3`; círculo blanco 48 px con `fan` 22 px `#E9B949`; textos nombre 16 px/500 `#0A0A0A` y área 14 px `#4A403B` (6,69:1); `chevron-down` 18 px al final. `aria-label="Cambiar de proyecto"`.
- Estados: hover fondo `#D5C6C0`; foco: anillo v1 sobre la píldora (`:has(select:focus-visible)`); abierto: el menú es el nativo del sistema.
- Ejemplo: "Proyecto VinteX / Diseño y desarrollo".
- Aceptación: píldora arena oscura de 64 px con círculo blanco y molinillo amarillo, dos líneas de texto y flecha; al elegir otro proyecto cambia el texto.

### 4.7 Productividad — `src/components/lisso/Productividad.tsx`

- Props: `{ pct: number; etiqueta: string }`.
- Estructura: `div#productividad` con `p` cifra `text-[clamp(4.5rem,7vw,6rem)] leading-[0.9] font-normal tracking-[-0.04em] tabular-nums` → "85 %" (U+202F); `p` etiqueta 16 px/400 `#0A0A0A` a 8 px.
- Estados: no interactivo.
- Aceptación: "85 %" negro, fino, de 96 px a 1440 px, con "Productividad de hoy" justo debajo alineado a la izquierda; nada más alrededor.

### 4.8 TarjetaActividad — `src/components/lisso/TarjetaActividad.tsx`

- Props: `{ titulo: string; chip: string; datos: Actividad[]; explicacion: string }`.
- Estructura: `article.relative.rounded-[24px].bg-[#F9D162].px-5.pt-5.pb-7`; fila cabecera `justify-between`: `h2` 16 px/500 `#0A0A0A` + chip violeta "Resumen"; `dl.grid.grid-cols-3.mt-6` con `dd` 36 px/500 "26 h" y `dt` 14 px `#5C4510` debajo (orden visual con `flex-col-reverse`). Botón circular blanco 44 px (`info` 20 px) `absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2`, `popovertarget` a un popover nativo con la explicación.
- Estados: botón hover `#F4F4F5`; foco anillo v1; popover abierto: tarjeta blanca radio 16 px, máx 280 px.
- Aceptación: tarjeta amarilla plana, tres cifras grandes alineadas en tres columnas con etiqueta marrón debajo, chip violeta arriba a la derecha y un círculo blanco que muerde el borde inferior centrado.

### 4.9 TarjetaReunion — `src/components/lisso/TarjetaReunion.tsx`

- Props: `{ reunion: Reunion; avatares: ReactNode; unido: boolean; onUnirse: () => void }`.
- Estructura: `article.rounded-[24px].bg-white.p-6` sombra §1.2. Cabecera: `phone` 18 px + `h3` 22 px/400 y chip verde "Reunión" a la derecha. `hr` `#EEEEEE` `my-4`. `dl.grid.grid-cols-3.gap-4`: etiqueta 14 px `#71717A`, valor 15 px `#0A0A0A` a 4 px; la tercera columna alineada a la derecha. `hr`. Pie `flex items-center justify-between`: slot avatares + "¿Te unes?" 14 px `#71717A`; botón píldora gris.
- Estados: botón hover `#E2E4E7`; foco anillo v1; activo (`unido`) texto "Ya estás dentro" con `check` 16 px y `aria-pressed="true"`.
- Ejemplo: `reuniones[0]`; la segunda tarjeta usa `reuniones[1]`.
- Aceptación: tarjeta blanca de esquinas de 24 px con título, chip verde, dos divisores finos, tres columnas etiqueta/valor y pie con avatares a la izquierda y botón gris en píldora a la derecha.

### 4.10 TarjetaTarea — `src/components/lisso/TarjetaTarea.tsx`

- Props: `{ tarea: Tarea; avatares: ReactNode; onEmpezar: () => void }`.
- Estructura: igual que TarjetaReunion con `xl:rotate-[-3deg]` y sombra de destacada. Cabecera: `chart-no-axes-column` 18 px + `h3`; a la derecha chip rojo con `flame` "Prioridad alta" (solo si `prioridadAlta`) y chip amarillo "Tarea", gap 4 px. `dl` Tema / Descripción (máx 2 líneas) / Fecha límite. Pie: "Responsables:" 14 px `#71717A` + avatares; botón píldora negra "Empezar con IA".
- Estados: botón hover `#27272A`; foco anillo `#93B4FF` (sobre negro); pulsado `scale-[0.98]` 100 ms.
- Aceptación: tarjeta girada unos 3° a la izquierda solo en escritorio, con más sombra que las otras, chips rojo y amarillo juntos arriba a la derecha y botón negro con estrella amarilla abajo a la derecha.

### 4.11 SolicitudesRapidas — `src/components/lisso/SolicitudesRapidas.tsx`

- Props: `{ titulo: string; items: string[]; onPedir: (t: string) => void; hrefNueva: string }`.
- Estructura: `section#analisis`; cabecera `flex justify-between`: círculo blanco 32 px con `flower` 18 px `#F97316` + `h2` 22 px/400; enlace "+ Nueva tarea" 15 px `#0A0A0A` con `plus` 16 px (alto 44 px) a `#tareas`. `ul` con divisores `rgb(10 10 10 / 0.08)` arriba de cada fila; cada fila es un `button` ancho completo, `py-3 min-h-14`, texto 15 px/400 izquierda (máx 2 líneas) y `play` 12 px relleno `#0A0A0A` a la derecha, `aria-label` = `Pedir: …`.
- Estados: hover fondo `rgb(255 255 255 / 0.5)` con radio 12 px; foco anillo v1; activo el último pedido muestra el triángulo en `#5458D4`.
- Aceptación: icono naranja en círculo, título grande fino, "+ Nueva tarea" a la derecha, tres filas de dos líneas separadas por líneas tenues, cada una con triángulo negro al final.

### 4.12 TarjetaVoz — `src/components/lisso/TarjetaVoz.tsx`

- Props: `{ chip: string; frase: string; ultimo?: string; micAviso: string }`.
- Estructura: `article.relative.rounded-[24px].bg-white/50.border.border-white/60.px-5.pt-5.pb-8`; chip violeta; fila `flex items-center justify-between mt-4`: frase 24 px/400 -0,02em (máx 2 líneas, ancho 10ch); onda `aria-hidden` de 28 barras `w-[3px]` gap 4 px, alturas fijas `[12,20,32,44,28,16,10,8,14,22,30,18,12,24,34,20,14,26,18,12,22,30,16,10,18,12,8,6]` px, color `#6C6EDD`, las 4 últimas con opacidad 0,6/0,45/0,3/0,15. Si `ultimo`, línea 14 px `#57534E` "Último pedido: …" con `aria-live="polite"`. Micrófono: círculo blanco 44 px `mic` 20 px, mordiendo el borde inferior, `popovertarget` a popover con `micAviso`.
- Estados: micrófono hover `#F4F4F5`; foco anillo v1. Sin animación de la onda.
- Aceptación: tarjeta translúcida clara, chip violeta, frase en dos líneas a la izquierda y onda violeta estática a la derecha, círculo blanco con micrófono centrado sobre el borde inferior.

---

## 5. Orden de integración (un solo agente, al final)

Solo el agente integrador toca `src/App.tsx` (y, si hace falta, `src/index.css`). Pasos:

1. Verificar que el paso 4.0 está hecho y que `bun run build` pasa con los 12 archivos nuevos.
2. Reescribir `App.tsx` (los componentes de `components/panel/` dejan de montarse; no se borran en este paso):
   ```tsx
   const [vista, setVista] = useState<"privado" | "equipo">("equipo")
   const [proy, setProy] = useState(0)
   const [unidas, setUnidas] = useState<string[]>([])
   const [pedido, setPedido] = useState<string>()
   <FondoPagina />
   <a href="#contenido">Saltar al contenido</a>
   <div className="mx-auto max-w-[1392px] px-4 sm:px-6 xl:px-12">
     <BarraNavegacion marca pestanas acciones={<SelectorPrivadoEquipo valor={vista} onCambiar={setVista} />} />
     <main id="contenido">
       <Saludo persona={usuario} ... derecha={vista === "equipo" && <EquipoAvatares tamano="md" conFondo .../>} />
       <div className="mt-10 grid ... [grid-template-areas:...]">   {/* §3 */}
         <div className="[grid-area:izq] flex flex-col"> SelectorProyecto · Productividad (mt-16) · TarjetaActividad (mt-6) </div>
         <section id="tareas" className="[grid-area:centro] flex flex-col gap-6"> h2 xl:sr-only · TarjetaReunion(0) · TarjetaTarea · TarjetaReunion(1) </section>
         <div className="[grid-area:der] flex flex-col gap-10"> SolicitudesRapidas · TarjetaVoz </div>
       </div>
     </main>
   </div>
   ```
   `onUnirse` alterna el id en `unidas`; `onPedir` y `onEmpezar` (con el título de la tarea) hacen `setPedido`; `TarjetaVoz` recibe `ultimo={pedido}`.
3. `body` deja el fondo `#F4F5F7` de v1: `bg-transparent` para que se vea `FondoPagina`.
4. Cerrar con `bun run build` y `bun run lint` en verde, y la verificación de §8.

---

## 6. Reglas para los subagentes

1. Escribe **solo** tu archivo de la tabla §7. No toques `App.tsx`, `index.css`, `datos/`, `textos/`, `components/ui/`, `components/panel/` ni el archivo de otro subagente.
2. `src/datos/ejemplo.ts` y `src/textos/es.ts` son de solo lectura. Si falta un dato o un texto, no lo inventes en el componente: pídelo al orquestador en tu respuesta final con el nombre y el valor propuestos.
3. Sin dependencias nuevas. Disponibles: React 19, Tailwind 4, Lucide, Geist, `cn`, cva. Si un icono de Lucide no existe en la versión instalada, usa el más parecido y dilo.
4. Todo texto visible y todo `aria-label` en español, llegando por props.
5. Sin temporizadores falsos: nada de `setTimeout`/`setInterval`, contadores animados, cargas simuladas ni ondas que "escuchan".
6. Valores de este documento literalmente (hex, px, radios, sombras). Si algo no se puede cumplir, dilo; no lo cambies en silencio.
7. Antes de cerrar, ejecuta las skills **better-ui** e **impeccable** sobre tu componente y aplica lo que no contradiga este documento.
8. Verifica con **chrome-devtools** montando tu componente en una página temporal que no se versiona (o pidiendo al integrador un montaje previo): captura de página completa, captura del recorte de tu componente y `list_console_messages` sin errores. Compara con la zona equivalente de `ui/docs/referencias/ref-12.png` y escribe en tu respuesta qué difiere.
9. Respuesta final: ruta del archivo, props exportadas, datos o textos que faltan, y las diferencias con ref-12.

## 7. Propiedad de archivos

| Componente | Archivo (único dueño) |
|---|---|
| FondoPagina | `src/components/lisso/FondoPagina.tsx` |
| BarraNavegacion | `src/components/lisso/BarraNavegacion.tsx` |
| SelectorPrivadoEquipo | `src/components/lisso/SelectorPrivadoEquipo.tsx` |
| Saludo | `src/components/lisso/Saludo.tsx` |
| EquipoAvatares | `src/components/lisso/EquipoAvatares.tsx` |
| SelectorProyecto | `src/components/lisso/SelectorProyecto.tsx` |
| Productividad | `src/components/lisso/Productividad.tsx` |
| TarjetaActividad | `src/components/lisso/TarjetaActividad.tsx` |
| TarjetaReunion | `src/components/lisso/TarjetaReunion.tsx` |
| TarjetaTarea | `src/components/lisso/TarjetaTarea.tsx` |
| SolicitudesRapidas | `src/components/lisso/SolicitudesRapidas.tsx` |
| TarjetaVoz | `src/components/lisso/TarjetaVoz.tsx` |
| Preparación 4.0 (datos, textos) | orquestador: `src/datos/ejemplo.ts`, `src/textos/es.ts` |
| Integración | agente integrador: `src/App.tsx`, `src/index.css` |

## 8. Criterio global de fidelidad (captura a 1440 × 900 frente a ref-12)

1. El fondo es arena rosada con bruma blanca al centro-derecha y una cresta de duna abajo a la izquierda; no hay marco blanco ni fondo gris exterior.
2. Arriba hay una sola píldora blanca de 64 px de alto y radio 20 px con marca a la izquierda, 4 pestañas de texto centradas ("Panel" en negro y más gruesa), el selector Privado/Equipo con "Equipo" en píldora negra y un círculo negro con campana.
3. El saludo "¡Hola, Marco!" (≈ 44 px, peso fino) con avatar redondo de 52 px, "Tareas de hoy" centrado sobre la columna central y la píldora blanca de avatares "+9" a la derecha, todo en la misma línea, con un divisor fino debajo.
4. Hay tres columnas: izquierda ≈ 312 px, centro ≤ 456 px, derecha ≈ 336 px, con más aire entre columnas que dentro de ellas.
5. La columna izquierda muestra, de arriba abajo, la píldora arena del proyecto con molinillo amarillo, "85 %" en negro fino de 96 px con "Productividad de hoy" debajo, y la tarjeta amarilla plana con tres cifras "26 h / 11 h / 6 h".
6. La columna central apila tres tarjetas blancas de radio 24 px; la segunda (tarea) está girada unos 3° a la izquierda, tiene más sombra y monta ligeramente sobre la tercera.
7. Los chips son píldoras de 24 px: verde "Reunión", rojo con llama "Prioridad alta", amarillo "Tarea" y violeta "Resumen" / "Tareas por voz"; todos con texto legible (≥ 4,5:1).
8. Los botones de acción son píldoras: gris claro "Unirse a la reunión" y negro "Empezar con IA" con estrella amarilla; los avatares se solapan con anillo blanco y terminan en un círculo "+N".
9. La columna derecha tiene "Solicitudes rápidas" con icono naranja en círculo, tres filas de dos líneas con triángulo negro y separadores tenues, y debajo la tarjeta translúcida de voz con la onda violeta estática.
10. Los círculos blancos (info en la tarjeta amarilla, micrófono en la de voz) muerden el borde inferior de su tarjeta, centrados; la consola no tiene errores, y a 768 px y 375 px las columnas se reordenan según §3 sin desbordes horizontales ni texto cortado.
