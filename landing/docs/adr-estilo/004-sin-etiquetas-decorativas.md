# ADR 004: Sin etiquetas decorativas

- **Estado:** Aceptado
- **Fecha:** 2026-12-10

## Contexto

Las etiquetas tipo píldora gris, los badges de categoría y los eyebrows (texto pequeño encima del titular) se asocian con páginas hechas con IA. El usuario pidió explícitamente no usarlos.

## Decisión

- Prohibido: píldoras grises de categoría, badges de categoría y eyebrows sobre titulares.
- `Badge` solo para estados reales: `success`, `warning` y `destructive`.
- Los `Badge` aparecen únicamente dentro de las ventanas simuladas del sistema (cotizaciones, adelantos y saldos).

## Consecuencias

- `src/components/ui/badge.tsx` lleva el comentario "Solo estados. Prohibido como etiqueta decorativa o de categoría." Mantenerlo.
- Para destacar algo se usa el titular en dos tonos, no una etiqueta encima.
- Los textos de estado simples (por ejemplo "Borrador") van en texto gris, no en píldora.
