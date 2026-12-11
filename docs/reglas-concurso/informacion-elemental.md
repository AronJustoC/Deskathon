# Deskathon: información elemental

Resumen de la charla de Pasho (slides 9 a 17) y de la web oficial. Fuente de verdad: https://deskathon.deska.dev/

## Fechas y horarios

| Momento | Cuándo |
|---|---|
| Evento | 10 al 12 de diciembre de 2026 (hora de México, UTC−6) |
| Arranque | Jueves 10, 1:00 p.m. |
| Cierre de registro | Jueves 10, 6:00 p.m. según FAQ. La home dice 1:00 p.m. **Confirmar.** |
| **Cierre de entregas** | **Sábado 12, 12:00 p.m. (mediodía). Fecha límite dura.** |
| Premiación | Sábado 12, 2:00 p.m. |

Horario de sede: jueves y viernes 1:00 a 6:00 p.m.; sábado desde 11:00 a.m. hasta terminar la premiación.

### Agenda del jueves 10 (slide 17)

| Hora | Actividad | Quién |
|---|---|---|
| 1:30 p.m. | Trabaja con empresas de Estados Unidos desde Latinoamérica | Howdy |
| 2:00 p.m. | Todo lo que necesitas saber para trabajar con IA | Pasho |
| 3:00 p.m. | Comida | En la sede |
| 4:00 p.m. | Lvl up your AI game | Markos Aguilar |
| 5:00 p.m. | Efectividad antes que escalabilidad | Leonardo Daniel León Gutiérrez |
| 6:00 p.m. | Cierra la sede y el registro | — |

Tip de la slide: ¿llegaste solo o sin idea? Arma equipo en la mesa de ideas.

## El reto (slides 9 y 10)

> Construye un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan **un trabajo completo** por ella. No solo que le respondan.

No quieren otro chat. Ejemplos de lo esperado:
- Pide un video → recibe el video editado.
- Pide un viaje → recibe el viaje planeado.
- Pide una tienda → recibe la tienda armada.

Lo que importa: que funcione para alguien que no programa.

## Cómo se califica (criterios del jurado): prioridad alta

Fuente: diapositiva "Cómo se ganan los 100 puntos" (charla día 01, cierre). Imagen: `docs/img/dia01-criterios-jurado.png`. Los criterios están publicados en deskathon.deska.dev: 100 puntos, más hasta 10 de extra por integrarse a Deska.

| Criterio | Pts | Texto de la diapositiva | Qué demostrar |
|---|---|---|---|
| Resultado de punta a punta | **30** | En el video, alguien pide algo y recibe el resultado terminado. | Un pedido real, de inicio a fin, en el video. |
| Los agentes hacen el trabajo | **25** | El agente decide y actúa con herramientas, archivos o APIs. | Que el agente ejecute acciones reales, no solo responda texto. |
| Para el consumidor | **20** | Lo usaría alguien que no programa, sin explicación. | Una persona que no programa usa el producto sin que se le explique. |
| Originalidad | **15** | Una idea que no habíamos visto. No otro chat. | Un enfoque que no sea un chat con respuestas. |
| Video y descripción | **10** | En 2 minutos: qué es, para quién y cómo funciona. | Video de 2 minutos o menos con esas tres respuestas. |
| **Extra: integrado a Deska** | **+10** | Como community panel, con acciones que… | Panel integrado. La diapositiva está cortada en pantalla; la descripción completa va en deskathon.deska.dev. |

Detalle del extra (de la versión anterior de este documento; no aparece completo en la diapositiva nueva): hasta 7 pts como community panel y 3 pts si otros agentes en Deska pueden usar sus acciones. El README del proyecto debe explicar cómo instalarlo.

Puntos que más pesan: **resultado terminado (30)** y **agentes que actúan (25)**. Un chat que solo responde pierde ahí.

Recomendaciones para puntuar (aplicadas a nuestro proyecto):
- **30 pts:** el video muestra un pedido completo, con el resultado final visible. Los KPIs del producto (`docs/propuestas/kpis-producto-end-to-end.md`, K1 y K2) sirven de evidencia de que el resultado llega.
- **25 pts:** el panel declara acciones `read` o `write` reales y el video muestra que el agente las ejecuta. Sin esto, el panel parece un chat.
- **20 pts:** probar el panel con una persona que no programa antes de grabar. Si necesita explicación, el criterio no se cumple.
- **15 pts:** justificar en la descripción qué hace distinto, en una frase.
- **10 pts:** el video responde qué es, para quién y cómo funciona, en ese orden, en menos de 2 minutos (ver `docs/propuestas/presentacion-2min-kpis.md`).
- **+10 pts:** integrar como panel de Deska y documentar la instalación en el README.

Otras reglas:
- Las calificaciones del jurado no se publican.
- Programar con Deska no da puntos por sí mismo. Solo cuenta la integración como panel.
- El equipo de Deska puede participar, pero no gana premios.

## La entrega (slide 14): prioridad alta

Se sube desde la página, en **«Mi equipo»**. Cuenta la **última versión guardada** antes del cierre.

| Qué | Requisito |
|---|---|
| **Repositorio** | Público, en GitHub o GitLab. |
| **Video** | **Máximo 2 minutos**. En YouTube, Loom, Drive o Vimeo, que se vea **sin cuenta**. |
| **Descripción** | Qué resuelve, cómo se usa y qué hacen los agentes. |
| Enlace para probarlo | Opcional. |
| Panel de Deska | Opcional, **+10**. |

**Cierre de entregas: sábado 12 a mediodía.** Si no está subido a esa hora, no cuenta.

Nadie presenta en vivo. Lo que se evalúa es lo entregado.

Checklist antes de las 12:00 p.m. del sábado:
- [ ] Repo público en GitHub o GitLab, con README.
- [ ] Video de 2 min o menos, visible sin login.
- [ ] Descripción: qué resuelve, cómo se usa, qué agentes hacen qué.
- [ ] Enlace para probarlo (si aplica).
- [ ] Panel de Deska y README de instalación (si aplica, +10).
- [ ] Guardado en «Mi equipo» y revisado el enlace del video desde otra sesión.

## Registro y equipos

- Regístrate en https://deskathon.deska.dev/registro. Presencial: `?asistencia=presencial`. En línea: `?asistencia=remoto`.
- Equipos de **1 a 4 personas**. Se puede ir solo.
- Equipos mixtos (presenciales y en línea) permitidos.
- Cambiar equipo o sede desde «Mi equipo» / «Mi perfil».

## Premios

| Lugar | Efectivo | Tokens cheapllm |
|---|---|---|
| 1.º | US$300 | US$200 |
| 2.º | US$150 | US$150 |
| 3.º | US$100 | US$100 |

Más de US$1,000 en total, un premio por equipo. Cada ganador además recibe Deska Teams 6 meses y mentoría con Pasho por 2 meses.

## Ayuda (slide 16)

- Discord `#deskathon-preguntas`: preguntas para el stream; Pasho responde al aire.
- Discord `#deskathon-dudas`: reglas, entrega o tu proyecto.
- En la sede: pregúntale al staff.
- Reglas, temática, Discord y stream: https://deskathon.deska.dev/en-vivo

## Pláticas

- Pasho: jue 2:00 p.m. (IA), vie 2:00 p.m. (varios agentes), vie 5:00 p.m. (deploy de tu proyecto).
- Markos Aguilar: jue 4:00 p.m.
- Leonardo Daniel León Gutiérrez: jue 5:00 p.m.
- Howdy: jue 1:30 p.m.
- UNIAT y Zeyry Miranda: ver https://deskathon.deska.dev/platicas

## Imágenes de referencia

Slides originales en `docs/img/`:

### Slide 9: El reto
![El reto](img/slide-09-reto.png)

### Slide 10: No queremos otro chat
![No queremos otro chat](img/slide-10-no-chat.png)

### Slide 12: Cómo se califica
![Cómo se califica](img/slide-12-calificacion.png)

### Slide 14: Qué entregas
![Qué entregas](img/slide-14-entrega.png)

### Slide 16: Dudas
![Dudas](img/slide-16-dudas.png)

### Slide 17: Lo que sigue hoy
![Agenda de hoy](img/slide-17-hoy.png)
