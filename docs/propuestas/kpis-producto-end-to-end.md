# KPIs del producto y demo de punta a punta

Supuesto: el producto es **Recorte** (creador de reels a partir de un video largo), según la recomendación de `docs/adr/0001-foros-vs-reels.md` y `docs/reglas-concurso/pilar-agentes-para-todos.md`. Si cambia el producto, cambian el problema y los eventos, no el método.

Principio: **la app mide sus propios KPIs**. Ningún número de la presentación sale de una estimación. Cada KPI se calcula con eventos guardados por el propio panel y se muestra en pantalla durante la demo.

## 1. Qué resuelve

- **Problema:** una persona no técnica tiene un video largo (charla, entrevista, clase) y quiere reels verticales de 9:16 con subtítulos. Hoy lo hace a mano en un editor, o no lo hace.
- **Promesa:** pide el reel y recibe clips terminados (cortados, en vertical, con subtítulos), sin abrir un editor.
- **Quién lo usa:** creadores pequeños y personas que publican contenido sin saber editar.

## 2. Línea base (se mide, no se supone)

Antes de cualquier número del producto, el equipo mide el proceso manual con la misma pieza de video:

1. Elegir un video de referencia (por ejemplo, 15 minutos de charla).
2. Crear un reel de 30 a 60 segundos a mano, con el editor que use la persona. Cronometrar desde abrir el video hasta exportar.
3. Repetir 5 veces. Guardar cada tiempo en `docs/mediciones/linea-base.md`.
4. Usar la **mediana**, no el promedio.

Este tiempo es la línea base del KPI 1. Si el producto no lo mejora, el KPI no se presenta como logro.

## 3. KPIs del producto

| # | KPI | Definición | Cálculo (eventos) | Meta inicial |
|---|---|---|---|---|
| K1 | **Tiempo a primer clip** | Segundos desde que se pide el encargo hasta que aparece el primer clip listo. | `clip_ready` (primero) − `request_created` | Menor que la línea base de crear un reel a mano. |
| K2 | **Tiempo total de encargo** | Segundos desde el pedido hasta que terminan todos los clips. | `job_done` − `request_created` | Comparar contra la línea base completa. |
| K3 | **Tasa de éxito** | % de encargos que terminan con al menos un clip, sin error. | `jobs_done / jobs_total` | ≥ 80% en la demo. |
| K4 | **Tasa de aceptación** | % de clips que la persona marca como listos sin editarlos. | `clip_accepted / clip_ready` | Se fija después de la primera medición. |
| K5 | **Minutos de intervención** | Minutos que la persona edita después de recibir el clip. | Suma de `duracion_s` de `clip_edited` | Menor cuanto mejor. |
| K6 | **Tiempo de uso** | Minutos por sesión y por semana con el panel abierto. | Suma de `session.start` a `session.end`. | Informativo. |

Recomendación para la presentación: **K1 y K2 en el mismo gráfico que la línea base**, con K3 como respaldo. K4 y K5 muestran calidad. K6 muestra uso.

## 4. Eventos que guarda el panel

Almacenamiento: `deska.storage` con la clave `metricas`. Solo se guardan **eventos y tiempos**; nunca el video ni el contenido del clip.

Ejemplo de esquema (valores ilustrativos):

```json
[
  { "tipo": "request_created", "jobId": "j-001", "at": "2026-12-10T15:02:11Z" },
  { "tipo": "clip_ready", "jobId": "j-001", "clipId": "c-1", "at": "2026-12-10T15:03:40Z" },
  { "tipo": "clip_accepted", "jobId": "j-001", "clipId": "c-1", "at": "2026-12-10T15:04:05Z" },
  { "tipo": "clip_edited", "jobId": "j-001", "clipId": "c-2", "duracion_s": 45, "at": "2026-12-10T15:06:00Z" },
  { "tipo": "job_done", "jobId": "j-001", "at": "2026-12-10T15:06:30Z" },
  { "tipo": "job_failed", "jobId": "j-002", "motivo": "timeout", "at": "2026-12-10T15:20:00Z" }
]
```

Reglas:
- Un evento por transición. El panel no inventa eventos que el agente no confirmó.
- El agente escribe los eventos de proceso (`clip_ready`, `job_done`, `job_failed`) con una acción `write`. La persona escribe los de decisión (`clip_accepted`, `clip_edited`).
- Formato de fecha: ISO 8601 en UTC.
- Límite: 100 eventos por panel (los más antiguos se descartan). Si se necesita historial largo, exportar a un archivo con `deska.files`.

## 5. Demo de punta a punta (la que se muestra en vivo)

Orden fijo, pensado para que se entienda sin audio:

1. **Panel vacío.** Se ve la línea base escrita en pantalla y el contador de sesión (K6).
2. **Pedido.** La persona elige el video y pide "reels verticales". Aparece `request_created` y el reloj de K1 empieza.
3. **Proceso.** El agente de Deska trabaja. El panel muestra el estado (en cola, procesando, listo) con eventos en vivo.
4. **Primer clip.** Aparece el clip; el reloj de K1 se detiene y se muestra su valor contra la línea base.
5. **Aceptación.** La persona acepta un clip (`clip_accepted`) y edita otro (`clip_edited`, con duración).
6. **Cierre.** `job_done`: el reloj de K2 se detiene. El panel muestra K1 a K5 en un resumen.

Dependencias por verificar antes de la demo (no están verificadas):
- **Video de entrada:** el límite de 32 MB por archivo de `deska.files` no alcanza para videos largos. Propuesta: el agente lee el video desde la carpeta de la tarea y el panel solo recibe miniaturas y texto (como en `docs/adr/0001-foros-vs-reels.md`). Falta verificar que el agente pueda leer ese archivo.
- **Acciones del agente:** las acciones `write` del panel (`add_clip`, `set_status`) deben aceptar los eventos de proceso. Verificar en la app.
- **Evento de visibilidad:** para K6 hace falta el evento de visibilidad; confirmar en la versión 2.11.0.

## 6. Qué se entrega a la presentación

- Un solo gráfico: K1 y K2 contra la línea base, con mediana y número de repeticiones.
- Una línea: "Medido en la app: X clips, tasa de éxito Y%".
- URL pública y repo (checklist de `docs/propuestas/presentacion-2min-kpis.md`).

## 7. Checklist de implementación

- [ ] Medir la línea base manual (5 repeticiones, mediana).
- [ ] Definir el esquema de eventos (sección 4) y probarlo en el panel de ejemplo.
- [ ] Vista de métricas dentro del panel: K1 a K6 y la línea base.
- [ ] Confirmar que el agente lee el video desde la carpeta de la tarea.
- [ ] Demo completa de punta a punta, grabada en menos de 2 minutos.
- [ ] Documentar en el repo cómo se calculan los KPIs (sección 3).
