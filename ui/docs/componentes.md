# Catálogo de componentes

Mapa de los componentes de `src/components` y de los colores por recurso de `src/lib/recursos.ts`. Las rutas son relativas a `ui/`. Los tipos cortos indican solo la forma, no la firma completa.

Galería visual equivalente: `src/catalogo.tsx`, que monta los átomos de marca, datos y tarjetas en una sola página.

## `src/components/ui/`

Primitivas de interfaz. Se apoyan en `class-variance-authority` y `@base-ui/react` (`useRender`, `mergeProps`).

| Componente | Archivo | Qué muestra | Props principales |
| --- | --- | --- | --- |
| `Badge` | `src/components/ui/badge.tsx` | Etiqueta compacta con tono semántico | `variant` (`oscuro`, `aviso`, `seguro`, `revisar`, `bien`, `atencion`, `critico`, `arriesgado`), `className`, `render` |
| `BarraProgreso` | `src/components/ui/barra-progreso.tsx` | Barra de avance horizontal | `valor` (0-100), `color?`, `className` |
| `BotonIcono` | `src/components/ui/boton-icono.tsx` | Botón circular solo con icono | `variant` (`blanco`), `aria-label` obligatorio |
| `Button` | `src/components/ui/button.tsx` | Botón con variantes y tamaños | `variant` (`default`, `outline`, `secondary`, `ghost`, `destructive`, `blanco`, `link`), `size` (`default`, `sm`, `lg`, `icon`) |
| `Card` | `src/components/ui/card.tsx` | Contenedor con tono y tamaño | `tono` (`blanco`, `lavanda`, `celeste`, `arena`, `destacada`), `size` |
| `Dialog` | `src/components/ui/dialog.tsx` | Diálogo modal completo | `Dialog` y sus partes: `DialogTrigger`, `DialogPortal`, `DialogClose`, `DialogOverlay`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`; `DialogContent` lleva `showCloseButton?` y `DialogFooter` también |
| `IconoCirculo` | `src/components/ui/icono-circulo.tsx` | Círculo blanco que envuelve un icono | `label?`, `className` |
| `Pestana` | `src/components/ui/pestana.tsx` | Pestaña con estado activo | `activa?`, `className`, props de `button` |
| `Segmentado` | `src/components/ui/segmentado.tsx` | Selector segmentado genérico | `opciones: Opcion<T>[]`, `valor: T`, `onChange`, `className`; exporta `Opcion<T>` |

## `src/components/atoms/datos/`

Visualizaciones de datos. `index.ts` reexporta todos los componentes y sus tipos.

| Componente | Archivo | Qué muestra | Props principales |
| --- | --- | --- | --- |
| `AnilloPorcentaje` | `src/components/atoms/datos/AnilloPorcentaje.tsx` | Anillo de progreso con etiqueta | `valor`, `color`, `etiqueta`, `className?` (por defecto `size-20`) |
| `BarraSegmentada` | `src/components/atoms/datos/BarraSegmentada.tsx` | Barra dividida en tramos de color | `tramos: TramoBarra[]` (`etiqueta`, `valor`, `color`) |
| `BarraUso` | `src/components/atoms/datos/BarraUso.tsx` | Uso de un recurso con cifra | `etiqueta`, `valor`, `color`, `cifra` |
| `DonaLeyenda` | `src/components/atoms/datos/DonaLeyenda.tsx` | Dona con total y leyenda | `segmentos: SegmentoDona[]`, `total`, `subtitulo` |
| `FilaProceso` | `src/components/atoms/datos/FilaProceso.tsx` | Fila de proceso con barra y cifra | `nombre`, `valor`, `cifra`, `color` |
| `HistogramaMinuto` | `src/components/atoms/datos/HistogramaMinuto.tsx` | Histograma de 60 barras | `valores: number[]`, `color` |
| `ListaProcesosDesplegable` | `src/components/atoms/datos/ListaProcesosDesplegable.tsx` | Lista de procesos expandible | `procesos: Proceso[]` |

## `src/components/atoms/marca/`

Identidad visual. `index.ts` reexporta todos los componentes.

| Componente | Archivo | Qué muestra | Props principales |
| --- | --- | --- | --- |
| `Favicon` | `src/components/atoms/marca/Favicon.tsx` | Marca reducida a favicon | Props de `span` |
| `Isotipo` | `src/components/atoms/marca/Isotipo.tsx` | Símbolo de la marca | `tamano?` (`sm`, `lg`) |
| `Lockup` | `src/components/atoms/marca/Lockup.tsx` | Isotipo más logotipo | Props de `div` |
| `LockupInvertido` | `src/components/atoms/marca/LockupInvertido.tsx` | Lockup para fondo oscuro | Props de `div` |
| `Logotipo` | `src/components/atoms/marca/Logotipo.tsx` | Nombre de la marca | `tamano?` |

## `src/components/atoms/tarjetas/`

Tarjetas compuestas. Esta carpeta no tiene `index.ts`.

| Componente | Archivo | Qué muestra | Props principales |
| --- | --- | --- | --- |
| `CabeceraSeccion` | `src/components/atoms/tarjetas/CabeceraSeccion.tsx` | Número, título y detalle de sección | `numero`, `titulo`, `detalle?` |
| `FilaAccion` | `src/components/atoms/tarjetas/FilaAccion.tsx` | Texto con acción al lado | `texto`, `onAccion` |
| `TarjetaBase` | `src/components/atoms/tarjetas/TarjetaBase.tsx` | Tarjeta con título y contenido | `titulo`, `children`, `accion?` |
| `TarjetaAccion` | `src/components/atoms/tarjetas/TarjetaAccion.tsx` | Métrica con icono y estado | `icono: IconName`, `tono?`, `titulo`, `cifra`, `estado`, `accion: ReactNode` |
| `TarjetaCuarentena` | `src/components/atoms/tarjetas/TarjetaCuarentena.tsx` | Cuarentena con cifra y restauración | `cifra`, `elementos: number`, `onRestaurar?` |
| `TarjetaRecomendacion` | `src/components/atoms/tarjetas/TarjetaRecomendacion.tsx` | Recomendación con antes y después | `titulo`, `detalle`, `ahora: number`, `despues: number` (porcentajes 0-100), `onAccion`, `onVerPorQue?` |
| `TarjetaRecurso` | `src/components/atoms/tarjetas/TarjetaRecurso.tsx` | Recurso seleccionable con anillo y estado | `nombre`, `cifra`, `detalle`, `valor`, `color`, `estado`, `seleccionada`, `onSelect` |

## `src/components/icons/`

Glifos SVG propios y su envoltorio.

| Componente | Archivo | Qué muestra | Props principales |
| --- | --- | --- | --- |
| `icons` | `src/components/icons/glifos.ts` | Registro de glifos SVG (`viewBox 0 0 24 24`) | Claves como `gauge`, `monitor`, `clock`, `plan`, `approve`, `quarantine`, `shield`, `cpu`, `ram`, `disk`, `process`, `trash`, `box`, `warning`, `key`, `config`, `git`, `db`, `services`, `lock` |
| `IconName` | `src/components/icons/glifos.ts` | Tipo con las claves de `icons` | `keyof typeof icons` |
| `IconoTile` | `src/components/icons/IconoTile.tsx` | Icono dentro de un tile con tono | `icon: IconName`, `tono: Tono`, `etiqueta?`, `variante?` (`do`, `closing`); exporta `Tono` y `VarianteTile` |

## `src/components/panel/`

Bloques de la pantalla principal.

| Componente | Archivo | Qué muestra | Props principales |
| --- | --- | --- | --- |
| `Cuarentena` | `src/components/panel/Cuarentena.tsx` | Lista de elementos en cuarentena | `elementos: ElementoCuarentena[]`, `onRestaurar: (id: string) => void` |
| `Navegacion` | `src/components/panel/Navegacion.tsx` | Navegación lateral con secciones | `enCuarentena: number`, `onAnalizar: () => void` |
| `QueOcupa` | `src/components/panel/QueOcupa.tsx` | Qué ocupa espacio por categoría | `categorias: Categoria[]` |
| `Recomendaciones` | `src/components/panel/Recomendaciones.tsx` | Recomendaciones seleccionables | `recs: Recomendacion[]`, `seleccionInicial: string[]`, `onMover: (ids: string[]) => void`, `onAnalizar: () => void` |
| `TarjetaDestacada` | `src/components/panel/TarjetaDestacada.tsx` | Tarjeta destacada de aviso o logro | `variante` (`aviso`, `bien`), `liberable`, `onVerQueLiberar`, `onAnalizar` |
| `TarjetaMetrica` | `src/components/panel/Tarjetas.tsx` | Métrica con barra, estado y reintento | `metrica: Metrica`, `tono` (`blanco`, `lavanda`, `celeste`, `arena`), `compacta?`, `cargando?`, `error?`, `datoExtra?`, `onReintentar?` |

`Tarjetas.tsx` también reexporta `BarraSegmentada`, `BarraUso` e `IconoCirculo` de `panel/atoms`.

## `src/components/panel/atoms/`

Átomos específicos del panel. Misma API que los de `ui/` en algunos casos, con props distintas.

| Componente | Archivo | Qué muestra | Props principales |
| --- | --- | --- | --- |
| `BarraSegmentada` | `src/components/panel/atoms/BarraSegmentada.tsx` | Barra de 10 segmentos con porcentaje | `pct`, `etiqueta` |
| `BarraUso` | `src/components/panel/atoms/BarraUso.tsx` | Uso con porcentaje y etiqueta | `pct`, `etiqueta`, `atenuada?`, `pistaBlanca?` |
| `IconoCirculo` | `src/components/panel/atoms/IconoCirculo.tsx` | Círculo con icono de Lucide | `icono: LucideIcon`, `sobre` (`tinte`, `blanco`, `oscuro`) |

## `src/lib/recursos.ts`

Colores por tipo de recurso. Son hex porque los SVG no resuelven `var()`.

| Export | Qué define |
| --- | --- |
| `RECURSO` | Mapa `memoria: #2563EB`, `procesador: #15803D`, `disco: #B45309`, `otros: #C2410C` |
| `Recurso` | `keyof typeof RECURSO` |
