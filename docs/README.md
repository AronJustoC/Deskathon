# Documentación del proyecto

Organizada por tipo. Lo que dicen las bases del concurso va separado de lo que proponemos y de lo que investigamos.

| Carpeta | Qué contiene |
|---|---|
| [reglas-concurso/](reglas-concurso/) | Bases, criterios de la rúbrica, charla de entrega y pilar del concurso. Fuente de verdad sobre lo que pide el jurado. |
| [plataforma-deska/](plataforma-deska/) | Cómo funcionan los paneles de Deska: restricciones, guía de carga, tutorial y ejemplos de panel. |
| [investigacion/](investigacion/) | Búsquedas y comparativas previas a cada decisión. |
| [propuestas/](propuestas/) | Productos y propuestas de paneles, KPIs y presentación. Son hipótesis, no decisiones. |
| [adr/](adr/) | Decisiones de arquitectura y producto, numeradas y correlacionadas. Índice cronológico en [adr/README.md](adr/README.md). |
| [img/](img/) | Imágenes usadas por los documentos. |

Regla: una decisión nueva va a `adr/` con `python3 adr/adr.py --new "Título"`. Una propuesta nueva va a `propuestas/` y, si se decide, genera un ADR que la cite.
