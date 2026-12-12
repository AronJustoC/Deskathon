---
adr: 0013
titulo: "Borrado definitivo desde cuarentena, solo por acción explícita"
fecha: 2026-12-12
estado: propuesta
relacionados: ["0008", "0011"]
---

# Borrado definitivo desde cuarentena, solo por acción explícita

Base: `docs/arquitectura/contrato-report-v1.md` (reglas de cuarentena), `docs/adr/0008-decisiones-grilling-mvp.md` (decisión 8), `docs/adr/0011-arquitectura-frontend.md` (decisión 8 de confirmación), `docs/orquestacion/planes/cuarentena-eliminar.md`.

## Contexto

La cuarentena mueve archivos y permite restaurarlos. La decisión 8 dice que nunca se borra sola y que la persona la vacía a mano. Falta una forma de vaciarla desde la UI: la persona pidió poder eliminar un elemento o toda la cuarentena. Borrar no se deshace, así que la regla de confirmación de `/apply` aplica igual.

## Decisión

Se añade borrado definitivo desde cuarentena, solo por acción explícita de la persona, con confirmación: `DELETE /api/v1/quarantine/{id}` para un elemento y `DELETE /api/v1/quarantine` con `confirmar: true` para vaciar todo. Ningún proceso lo llama de forma automática.

## Alternativas

| Opción | Pro | Contra |
|---|---|---|
| Borrado con confirmación por elemento y vaciar con confirmación (elegida) | Control por elemento; vaciado explícito | Dos endpoints nuevos y un diálogo más |
| Solo vaciar todo | Menos superficie | No permite quitar un elemento concreto |
| Borrado automático por antigüedad | Libera espacio sin pedirlo | Viola la decisión 8 |

## Consecuencias

- Ruta de borrado: solo dentro de la raíz de cuarentena. Un enlace se borra como enlace; su destino no se toca.
- Vaciar sin `confirmar: true` responde 400 `accion_no_confirmada`, también sin cuerpo.
- Si el vaciado falla a medias, el registro conserva lo que queda.
- Lo que se borra no vuelve: la UI lo dice en el diálogo.
- Verificar: tests de adaptador y API, y revisión independiente antes de mergear.

## Relacionados

Depende de `0008` (decisión 8: la cuarentena nunca se borra sola) y `0011` (confirmación explícita antes de aplicar).
