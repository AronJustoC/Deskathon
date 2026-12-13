# Plan: páginas separadas y componentes base de la UI

Pedido: separar la UI en páginas (no todo en una), dejar "Analizar" de Estado como lectura manual y mejorar los componentes base.

## P1. Páginas con ruta por hash

| Página | Ruta | Contenido |
|---|---|---|
| Estado | `#estado` (inicio) | Titular, tarjetas de recurso, "Qué lo consume", historial. Botón "Actualizar lectura" (antes "Analizar"): lectura manual del equipo, sin IA. |
| Liberar | `#liberar` | Selector de recurso y módulos por recurso (`MODULOS_POR_RECURSO`). Aquí vive el análisis con IA. |

- La barra lateral cambia de página y no hace scroll. Se quita el scroll-spy.
- Se ve una sola página a la vez. `hashchange` y la carga inicial eligen la página; un hash desconocido lleva a Estado.
- El recurso elegido sigue compartido (`penguinops.recurso`).

Salida: tests de navegación, tsc y Biome.

## P2. Componentes base

- Extraer de `zonas/Dashboard.tsx` (671 líneas) los componentes reutilizables a `componentes/`: Panel, Chip, TarjetaRecurso y los paneles de procesos, reparto e historial.
- Estados uniformes en los paneles: cargando, vacío, no disponible y error.
- Accesibilidad: foco visible, `aria-*` y contraste AA.
- Sin cambios de comportamiento.

Salida: `Dashboard.tsx` con menos de 250 líneas, los tests existentes pasan y hay tests de estados de panel.

## Orden y reglas

P1 y luego P2. Solo `ui/`. Los agentes no hacen commit. Verificación: `bunx biome check --write src tests && bunx tsc -b && bun run test`.
