---
adr: 0012
titulo: "Estilo gráfico de la landing de Companion"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0009", "0011"]
---

# Estilo gráfico de la landing de Companion

Base: `landing/docs/adr-estilo/` (001 a 005 y 007, copiados del proyecto de referencia `CotizadorDemo`) y `landing/src/styles/globals.css`.

## Contexto

La landing de Companion debe verse profesional y tener el mismo estilo visual que el proyecto de referencia, por instrucción del usuario. Las bases del concurso (`docs/reglas-concurso/informacion-elemental.md`) exigen claridad para alguien que no programa y no prometer lo que no existe. La landing vive en `landing/` y es independiente de `ui/` (el panel del companion).

## Decisión

Copiar el sistema visual de referencia y aplicarlo al contenido de Companion:

| Tema | Decisión | Fuente |
|---|---|---|
| Tipografía | Inter, peso 500 en titulares, interlineado 1.02, tracking -0.035em | ADR 003 |
| Fondo y superficies | Fondo gris `#f7f7f7`; paneles y tarjetas blancas | ADR 002 |
| Botones | Píldora. Primario negro `#171717`; secundario de vidrio | ADR 001 |
| Header | Vidrio flotante, sticky, blanco al 70 %, desenfoque | ADR 007 |
| Titulares | Dos tonos: parte principal en `#171717`, remate en `#6b6b6b`. Sin gradiente | ADR 005 |
| Etiquetas | Ninguna etiqueta decorativa ni eyebrow sobre los titulares | ADR 004 |
| Ritmo | 96 px entre secciones en escritorio, 64 px en móvil; contenedor de 1120 px | `globals.css` y landing |
| Imagen | Ilustración por texto y paneles; sin fotos de stock | Decisión de contenido |

Reglas de contenido que el estilo no puede romper:
- Mostrar solo lo que existe. El video aparece como "pendiente" hasta tenerlo.
- El ejemplo de recomendación se marca como ilustrativo.
- Integración con Deska se declara como etapa siguiente.

## Alternativas

| # | Alternativa | Por qué no |
|---|---|---|
| 1 | Diseño nuevo desde cero | El usuario pidió el mismo estilo que el proyecto de referencia |
| 2 | Space Grotesk en titulares | Descartada en el proyecto de referencia (ADR 003) |
| 3 | Gradiente en titulares | Descartado en el proyecto de referencia (ADR 005) |
| 4 | Fotos de stock | Sin fotos reales del producto; una foto genérica vende otra cosa |

## Consecuencias

- La regla `overused-font` de Impeccable marca Inter. Se suprimió con `ignore-value overused-font inter` en `.impeccable/config.json`, con la razón: el usuario eligió Inter en el proyecto de referencia.
- Se publicó un artifact con la misma landing, creado con HTML a mano, sin el tipo Design del servidor. Pendiente decidir si se rehace con ese tipo.
- La landing no está compilada todavía. El build se verifica antes de publicar la versión final.
- El video, el enlace al repositorio público y los créditos del concurso son pendientes; no se inventan.

## Relacionados

Depende de `0009` (hitos y reparto) y `0011` (el frontend del panel usa los mismos tokens de color y tipografía). Detalle técnico en `landing/src/styles/globals.css` y en `landing/docs/adr-estilo/`.
