# Presentación de 2 minutos: estructura y KPIs

Fuente de la estructura: charla "Deskathon 2026 | Live día 01", nivel 5 (Video), diapositiva "Dos minutos que se explican solos". Imágenes: `docs/img/dia01-lvl5-video.png` y `docs/img/dia01-lvl5-video-2.png`.

Regla del jurado (sección 5 de `docs/reglas-concurso/charla-dia-01-entrega.md`): el video dura **hasta 2 minutos** y debe explicar qué es y cómo funciona. Criterio: "En 2 minutos se entiende qué es y cómo funciona" (10 pts).

## 1. Estructura que propone la charla

| Tiempo | Qué va | Aplicación a nuestro proyecto |
|---|---|---|
| 0:00 | Para quién es y qué problema le quita, en una frase. | Una persona no técnica que quiere su resultado terminado sin programar. |
| 0:10 | El flujo principal, de corrido, en la URL pública. | Abrir el panel en Deska (o la URL pública del producto) y pedir un encargo de principio a fin. |
| 1:10 | Qué hacen los agentes por dentro. | Qué agente recibe el encargo, qué herramienta usa y qué devuelve el panel. |
| 1:35 | Un número que midieron y contra qué. | El KPI principal de la sección 3 (tiempo por tarea, con su línea base). |
| 1:50 | La URL y el repo, en pantalla. | URL pública y repositorio público. |

Pauta de la charla: el video debe explicarse solo. Conviene que cada segundo de pantalla muestre algo que se entiende sin audio (subtítulos o textos en pantalla).

## 2. Valor que da la plataforma (hipótesis a validar)

- **Ahorro por tarea:** pasar de **~7 min a ~1 min** para completar un encargo. **Hipótesis del equipo, sin medir.** No se presenta hasta tener la medición.
- **Ahorro acumulado:** tiempo ahorrado por encargo × número de encargos × número de personas.
- **Tiempo de uso:** cuánto tiempo pasa la persona con el panel por sesión y por semana.

Fórmulas:

```
ahorro_por_tarea      = tiempo_linea_base − tiempo_con_panel
ahorro_porcentaje     = ahorro_por_tarea / tiempo_linea_base
ahorro_acumulado      = ahorro_por_tarea × encargos_completados
```

Ejemplo ilustrativo con la hipótesis: (7 − 1) min × 100 encargos = **600 min (10 h)**. Reemplazar 100 por el dato real.

## 3. KPIs recomendados (en orden de prioridad)

| # | KPI | Definición | Cómo se mide | Uso en la presentación |
|---|---|---|---|---|
| 1 | **Tiempo por tarea** | Minutos desde que la persona pide el encargo hasta que recibe el resultado terminado. | Cronometrar la línea base (sin panel) y con panel, con la misma tarea. Mínimo 5 repeticiones por lado. | **Número principal (1:35).** Ej.: "7 min → 1 min (−86%)", solo si se midió. |
| 2 | **Tasa de resultado terminado** | % de encargos que se entregan completos sin que la persona corrija nada. | Encargos completos ÷ encargos totales en el periodo. | Respaldo del criterio "resultado de punta a punta" (30 pts). |
| 3 | **Ahorro acumulado** | Minutos ahorrados sumados entre todas las personas. | Ahorro por tarea × encargos completados. | Dato de escala. Solo si hay usuarios reales. |
| 4 | **Tiempo de uso** | Minutos por sesión y por semana con el panel abierto. | Tiempo entre apertura y cierre del panel. | Muestra que la gente vuelve. Pendiente: confirmar que el evento de visibilidad existe en la versión 2.11.0. |

Recomendación para los 2 minutos: **un solo número**, el 1 (tiempo por tarea), con su línea base y el método de medición escrito en pantalla. Los demás KPIs van en la descripción del video o en la sección "Impacto" del repo.

## 4. Plan de medición antes de la presentación

1. Elegir una tarea concreta (por ejemplo, "un viaje planeado" o "una tienda armada").
2. Hacer la tarea sin el panel: cronometrar 5 veces. Anotar cada tiempo.
3. Hacer la misma tarea con el panel: cronometrar 5 veces. Anotar cada tiempo.
4. Calcular la mediana de cada lado (no el promedio, para que un intento malo no lo distorsione).
5. Escribir en el repo y en el video: la tarea, el número de repeticiones y la mediana de cada lado.

Si la mediana con panel no llega a 1 minuto, el número del video cambia. El número debe ser el medido, no el hipotético.

## 5. Advertencias

- No presentar "7 min → 1 min" como resultado hasta medirlo.
- No sumar tiempos de personas que no usaron el panel.
- Sin usuarios reales, el KPI 3 (acumulado) no se muestra; el KPI 1 sí, porque se mide con una persona.
- Datos de otras fuentes (por ejemplo, el "+13 puntos" de la charla) se citan con su fuente; no se reutilizan como si fueran nuestros.

## 6. Checklist para el video de 2 minutos

- [ ] 0:00: una frase con para quién es y qué problema quita.
- [ ] 0:10: flujo completo en la URL pública, sin cortes.
- [ ] 1:10: qué hace cada agente, en una o dos frases.
- [ ] 1:35: KPI 1 con línea base y método en pantalla.
- [ ] 1:50: URL y repo visibles.
- [ ] Se entiende sin audio.
- [ ] Duración: 2:00 o menos.
