---
adr: 0008
titulo: "Decisiones del grilling para el MVP del companion"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0005", "0006", "0007"]
---

# Decisiones del grilling para el MVP del companion

Base: `docs/adr/0005-companion-local-remoto.md`, `docs/adr/0006-stack-frontend-escalable.md`, `docs/adr/0007-arquitectura-tipo-t3.md`, `docs/plataforma-deska/deska-paneles.md`, `docs/reglas-concurso/informacion-elemental.md` (rúbrica y cierre de entregas: sábado 12 dic, 12:00 p.m.).

## Contexto

El grilling recorre las decisiones pendientes del MVP, una pregunta a la vez. Este ADR registra las 19 decisiones del grilling. La pregunta 1 (horas por persona) no tuvo respuesta y no genera decisión.

## Decisiones

1. **Cuarentena real con restauración.** El MVP analiza, recomienda, la persona aprueba, mueve cachés o instaladores a cuarentena, muestra antes y después en GB, y se restaura con un comando. Nunca borra.
2. **Métricas del MVP: CPU, RAM, disco y procesos. Sin VRAM.** Decisión final. La VRAM separada se pidió desde el inicio del proyecto; queda como pendiente post-MVP.
3. **Sistemas operativos: Linux, Windows y macOS.** macOS se prueba con un runner de GitHub Actions, porque no hay Mac local.
4. **Deska no recibe datos en vivo.** Sin SSE ni sockets hacia Deska, y sin sondeo cada N segundos (costo de tokens y retraso). El panel de Deska tiene un botón "Analizar" manual.
5. **Gráficas.** El tiempo real vive en la UI del companion en `127.0.0.1`, con SSE. El panel de Deska dibuja gráficas de las lecturas que obtiene con cada pulsación, y puede guardar el historial en `deska.storage`.
6. **Acciones del panel de Deska: `read` y `write` con aprobación.** `read` analiza y lee el último informe. `write` propone la cuarentena y solo se aplica cuando la persona aprueba en el panel.
7. **Qué entra a cuarentena: instaladores, archivos grandes de Descargas y cachés de lista blanca.** La lista blanca incluye cachés regenerables (miniaturas, pip, npm). Excluye cachés que puedan romper apps.
8. **La cuarentena nunca se borra sola.** La persona la vacía a mano. Lo liberado se muestra como "en cuarentena", no como libre.
9. **Plan B si el agente de Deska no lee la máquina: informe pegado o subido al panel.** El panel dibuja las gráficas y propone la cuarentena. Se pierde el botón en vivo, no la aprobación.
10. **Prueba de consumidor hoy, con alguien ajeno al proyecto.** Anotamos dónde se traba. Son 15 a 20 minutos.
11. **Video: grabación de pantalla real con narración.** Muestra el ciclo real: análisis, cuarentena, antes y después, restauración.
12. **README con instalación en una línea y pasos del panel.** Cubre el extra de Deska (+10 pts).
13. **Criterio de MVP terminado: ciclo completo en Linux y en la UI del navegador.** Windows y macOS se declaran con binario que arranca, probado en runners. El resto va al README como pendiente.
14. **Máquina de la demo: esta máquina Linux.** Ya tiene cachés reales (~14 GB en ~/.cache). Los instaladores de la demo se colocan antes de grabar.
15. **Umbral de recomendación: caché o instalador mayor a 500 MB.** Evita listas de archivos pequeños que confunden.
16. **Cada recomendación muestra riesgo y beneficio en una frase, con "Ver detalle".** El detalle técnico (ruta, tamaño, motivo) va detrás del botón. Ejemplo y mock en la conversación del 2026-12-11.
17. **Aviso flotante de consecuencias.** Antes de aprobar, muestra qué procesos o programas usan el elemento: procesos que tienen el archivo abierto y sus hijos o servicios. Se calcula con psutil (`open_files()` y `children()`). No revisa dependencias de paquetes. El comportamiento en macOS se valida en el runner.
18. **Flujo de repo: rama corta por tarea, PR a main, revisión rápida.** Evita romper main a dos horas de la entrega.
19. **Alcance del aviso: solo lo que está abierto ahora.** No se incluyen dependencias de paquetes pip o npm.

## Nota sobre el mock

El mock del panel (preguntas 16 a 18) muestra el botón "Analizar", las métricas sin VRAM, el historial, y las recomendaciones con "Ver detalle" y "Aprobar cuarentena". El texto gris sale tenue en modo oscuro; se corrige al implementar.

## Puntos abiertos

- Verificar que el agente de Deska pueda leer la máquina al pulsar "Analizar". Sin esto no hay ejecución real.
- Verificar que la respuesta del agente llegue en menos de 30 s.
- El panel con `agent` requiere `sdk 8` y no puede declarar `network`.
- VRAM fuera del MVP (decisión 2). Pendiente post-MVP.

## Consecuencias

- El tiempo real en Deska queda fuera. El video muestra la UI del navegador para el tiempo real y el panel de Deska para el análisis manual.
- El criterio de resultado de punta a punta (30 pts) depende de la cuarentena real, así que la decisión 1 es la que más pesa.

## Relacionados

Completa `0005` y `0007`. Lo decidido aquí no cambia la arquitectura de un núcleo por máquina; cambia el alcance del MVP y el papel del panel de Deska.
