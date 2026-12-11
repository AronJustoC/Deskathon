# ADR 007: Header de vidrio flotante

- **Estado:** Aceptado
- **Fecha:** 2026-12-10

## Contexto

Un header a ancho completo con fondo sólido pesaba visualmente sobre el fondo gris. Se buscó un header que flote sobre el contenido y deje ver la página al hacer scroll.

## Decisión

- `SiteHeader.astro` es sticky (`top-3`, `z-20`), con margen lateral de 16 px.
- Contenedor de 1120 px con radio de 16 px (`rounded-2xl`).
- Fondo blanco al 70 % (`bg-white/70`) con desenfoque (`backdrop-blur-xl`).
- Borde negro muy suave (6 %). Sin sombra.
- Navegación de anclas (`#simulador`, `#plantillas`, `#sistema`, `#precio`, `#preguntas`, `#visita`), oculta en pantallas menores de 760 px.
- CTA "Agendar visita" con la variante primaria negra.

## Consecuencias

- El desenfoque requiere soporte de `backdrop-filter`. Sin él, el fondo blanco al 70 % sigue legible.
- Las secciones con ancla tienen `scroll-mt-24` para no quedar bajo el header.
- En móvil no hay menú: la navegación de anclas desaparece y solo queda el CTA. Revisar si hace falta un menú.
