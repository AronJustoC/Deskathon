# ADR 003: Inter en peso 500, sin fuente condensada

- **Estado:** Aceptado
- **Fecha:** 2026-12-10

## Contexto

La referencia visual usa una grotesca condensada en los titulares. Se evaluó instalar una fuente similar. Antes se había decidido titular en peso 700, como Notion, pero el resultado se veía pesado frente a la referencia.

## Decisión

- Inter Variable en todo el sitio. Space Grotesk descartado.
- Titulares en peso 500, con el eje `opsz` activo (`font-optical-sizing: auto`).
- Tracking -0.035em e interlineado 1.02 en la clase `.display`.
- No instalar una fuente condensada: se imita la densidad con Inter 500, el tracking y `opsz`.

## Consecuencias

- Una fuente menos que cargar y mantener.
- La forma condensada de la referencia no se reproduce; el resultado es más ancho que la referencia.
- Los titulares en 700 de la versión anterior quedan superados. `Simulador.tsx` aún tiene `font-bold` pendiente de revisar, y `creditos.astro` ya no lo usa.
