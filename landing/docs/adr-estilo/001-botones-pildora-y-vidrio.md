# ADR 001: Botones en píldora y variante de vidrio

- **Estado:** Aceptado
- **Fecha:** 2026-12-10

## Contexto

La versión anterior usaba botones con radio de 6 px. Con fondo gris y tarjetas blancas, esa forma se veía rígida frente a la referencia de la página de MacBook Pro de Apple, que el usuario tomó como guía. Sustituye la decisión previa de botón de 6 px.

## Decisión

- Todos los botones van en píldora (`rounded-full`, radio 999 px).
- Primario: negro #171717 con texto blanco.
- Secundario: vidrio, con fondo blanco al 60 %, desenfoque y borde negro al 10 %.
- Alturas: 32 px (`xs`), 36 px (`sm`) y 44 px (`default`/`lg`).
- Un solo botón primario por vista en el hero. El header también usa el primario por petición explícita del usuario.

## Consecuencias

- `src/components/ui/button.tsx` define las variantes `default` y `secondary` con estos valores.
- Las etiquetas de estado no usan la píldora de botón: van en `Badge`, con sus propias reglas (ver [ADR 004](./004-sin-etiquetas-decorativas.md)).
- Un botón negro en header y otro en hero compiten por atención. Queda como decisión del usuario, no se cambia sin su aval.
