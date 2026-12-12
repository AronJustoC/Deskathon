# Plan frontend React: gráficas en vivo

Estado: 2026-12-11. Borrador del planificador; no se implementa hasta que la persona lo apruebe. Referencia visual: artefacto v5 (`guia-diseno/v5/Main.dc.html`, scratchpad). Base: `docs/arquitectura/especificacion-frontend.md` y `docs/orquestacion/README.md`.

## Decisiones

- **uPlot** para series de tiempo (CPU por núcleo, memoria y swap, disco y red). Es un gráfico Canvas; React conserva una instancia por montaje y le entrega muestras nuevas con `setData`, sin reconstruirla.
- **Recharts 3.x** para barras por proceso y dona, si R1 confirma compatibilidad con la versión de React del proyecto. Mantener las etiquetas y valores fuera del SVG como texto DOM accesible; activar la capa de accesibilidad del gráfico.
- Mapa de calor por núcleo: SVG propio (120 `<rect>`); no hace falta librería.
- Colores: tokens CSS de `src/index.css` (`--mem`, `--cpu`, `--disco-dato`, `--naranja`). uPlot los lee con `getComputedStyle` al montar.
- Datos: búfer en anillo de 60 muestras por serie, fuera del estado de React (`useRef`); React solo re-renderiza las barras y la dona.
- Accesibilidad: uPlot dibuja en canvas, así que cada gráfica lleva `role="img"`, `aria-label` con la conclusión y un resumen `sr-only` que cambia al cambiar de recurso (no por tick).

## Límite de la representación visual

- La maqueta del artefacto muestra curvas, barras y dona SVG con cifras **ilustrativas y estáticas**. No representa telemetría real ni simula actualizaciones.
- En React, “en vivo” significa consumir muestras del reporte del núcleo. La frecuencia real depende de ese contrato; no añadir `setInterval` con cifras inventadas para aparentar actividad.
- La vista temporal inicial cubre 60 muestras. Al llegar una muestra nueva, el búfer desplaza la más antigua y uPlot recibe las columnas actualizadas.
- Recharts se reserva para comparaciones puntuales (procesos y distribución); no se usa para sustituir el gráfico temporal que se actualiza de forma continua.

## Diferencias con la especificación que hay que resolver

- La spec habla de `src/zonas/` y `src/componentes/`; el código real usa `src/components/panel/`. Este plan usa lo real.
- La spec pide Biome y Vitest; `package.json` hoy tiene oxlint y ningún runner de pruebas. R1 añade Vitest.
- `report@1` no tiene datos por núcleo, swap, red ni E/S de disco (ver R2). Hasta entonces, las gráficas usan `src/datos/ejemplo.ts`.

## Tareas

| # | Tarea | Archivos | Rol | depende_de | Paralela |
|---|---|---|---|---|---|
| R1 | Añadir `uplot`, Recharts 3.x (confirmar compatibilidad con React del proyecto), `vitest`, `@testing-library/react`, `jsdom`; script `test` | `ui/package.json`, `ui/bun.lock`, `ui/vite.config.ts` | Haiku | — | sí |
| R2 | Proponer campos opcionales en `report@1`: `cpu.por_nucleo[]`, `memoria.swap_usado_bytes`, `memoria.swap_total_bytes`, `disco.lectura_bps`, `disco.escritura_bps`, `red.recibido_bps`, `red.enviado_bps` (cambio compatible) | `docs/arquitectura/contrato-report-v1.md` (vía artifact) | Sonnet | — | sí |
| R3 | Búfer en anillo y formato columnar para uPlot, con prueba | `ui/src/lib/serie.ts`, `ui/tests/serie.test.ts` | Sonnet | R1 | sí (con R5–R8) |
| R4 | `GraficaLinea`: monta uPlot en `useRef`, `setData` por tick, `ResizeObserver`, destruye al desmontar | `ui/src/components/graficas/GraficaLinea.tsx` | Sonnet | R1, R3 | — |
| R5 | `BarrasProcesos`: Recharts `BarChart` horizontal, top 5, etiqueta directa | `ui/src/components/graficas/BarrasProcesos.tsx` | Sonnet | R1 | sí |
| R6 | `Dona`: Recharts `PieChart`, ≤ 4 segmentos + libre, leyenda con valores | `ui/src/components/graficas/Dona.tsx` | Sonnet | R1 | sí |
| R7 | `MapaCalor`: SVG núcleos × 60 s | `ui/src/components/graficas/MapaCalor.tsx` | Haiku | — | sí |
| R8 | Fixtures estáticas de ejemplo para núcleos, swap y E/S, con textos; sin generador de ticks | `ui/src/datos/ejemplo.ts`, `ui/src/textos/es.ts` | Haiku | — | sí |
| R9 | Integrar en el panel: selector de 4 recursos y paso 2 con las gráficas conectadas a los reportes; Pausar detiene la suscripción y pestaña oculta la suspende | `ui/src/App.tsx`, `ui/src/components/panel/QueOcupa.tsx` | Sonnet | R4, R5, R6, R7, R8 | — |
| V | Validación final | — | Opus high | R9 | — |

Paralelas: R1, R2, R7, R8 al inicio; luego R3, R5, R6 en cuanto termina R1. Cada ejecutor en su rama o carpeta (pendiente de `docs/orquestacion/README.md`).

## Criterios de aceptación

- **R1**: `bun install` sin errores; `bun run build` y `bun run test` pasan (aunque haya 0 pruebas).
- **R2**: tabla del contrato con los 7 campos marcados opcionales; ejemplo JSON actualizado; `python3 docs/adr/adr.py --check` pasa.
- **R3**: `bun run test` pasa; la prueba cubre: llena 60, la muestra 61 desplaza la 1, columnas con la misma longitud.
- **R4**: una sola instancia de uPlot por montaje (sin fugas al cambiar de recurso, comprobado en prueba con desmontaje); `setData` actualiza la serie y el desmontaje llama `destroy`; sin re-render de React por tick.
- **R5/R6**: render con datos de ejemplo en Testing Library; leyenda y valores en texto; `aria-label` presente.
- **R7**: 4 × 60 `<rect>`; color por intensidad con contraste ≥ 3:1 en el tramo alto.
- **R8**: fixtures deterministas y estáticas; valores dentro de rango (0–100 %, swap ≤ total, bps ≥ 0); sumas de leyendas coherentes; sin cadenas sueltas fuera de `es.ts`.
- **R9**: `bun run build` sin errores; captura a 1280x1000 comparable con v5; Pausar detiene las actualizaciones con `aria-pressed`; con `visibilityState=hidden` se suspende la suscripción.
- **V**: build, oxlint y Vitest en verde; revisión con `ecc:react-reviewer`; contraste texto 4,5:1 y gráficos 3:1; texto ≥ 14 px; objetivos ≥ 44 px.

## Loop

Tope de 3 intentos por tarea. El validador (Opus high) nunca es el modelo que escribió la tarea. Lo que falla vuelve al orquestador; al tercer intento se reporta a la persona.

## No verificado

- Tamaño final del bundle con uPlot + Recharts.
- Compatibilidad y avisos de Recharts 3.x con la versión de React instalada (resolver en R1).
