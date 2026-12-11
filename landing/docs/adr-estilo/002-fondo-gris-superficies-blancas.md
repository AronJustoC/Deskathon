# ADR 002: Fondo gris con superficies blancas

- **Estado:** Aceptado
- **Fecha:** 2026-12-10

## Contexto

La primera versión usaba fondo blanco en toda la página. Sin contraste de superficie, las tarjetas y paneles dependían de bordes o sombras para separarse, y la página se veía plana. La pasada Impeccable pidió separar bloques sin recargar la vista.

## Decisión

- Fondo de página `oklch(0.975 0 0)` (≈ #f7f7f7), token `--background`.
- Paneles y tarjetas en blanco (`--card`, `bg-white`).
- Las secciones alternan: paneles blancos entre secciones sobre gris.
- Texto #171717; texto secundario #6b6b6b, con 4,97:1 sobre el gris (cumple AA).

## Consecuencias

- Las superficies se separan por color, no por borde ni sombra (ver regla "borde o sombra, nunca ambos" en [decisiones-diseno.md](../decisiones-diseno.md)).
- El texto secundario queda justo por encima del mínimo AA. Si se aclara más, hay que volver a medir.
- Las tarjetas sobre gris llevan `bg-white`; las del panel blanco usan `bg-background` para invertir el contraste.
