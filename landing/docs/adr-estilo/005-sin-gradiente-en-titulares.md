# ADR 005: Sin gradiente en titulares

- **Estado:** Aceptado
- **Fecha:** 2026-12-10

## Contexto

La propuesta de diseño probó un titular con gradiente azul-violeta-rosa. El criterio de Impeccable lo desaconseja, y la referencia visual no lleva adornos. Se quitó.

## Decisión

- Los titulares no usan gradiente de texto (`bg-clip-text`, `background-clip: text`).
- El énfasis se logra con dos tonos sólidos: la primera parte en `foreground` y el remate en `muted-foreground` (clases `.display` y `.tone-2`).

## Consecuencias

- Revisar que no vuelvan gradientes en titulares al retocar la propuesta. Una búsqueda de `gradient` en `src/` debe dar cero resultados en la página.
- El remate en gris tiene menos contraste que el texto principal. Por eso el secundario se mide en 4,97:1 (ver [ADR 002](./002-fondo-gris-superficies-blancas.md)).
