---
adr: 0004
titulo: "Decisión: agente de optimización de recursos"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0003"]
---

# Decisión: agente de optimización de recursos

Estado: propuesta. Base: `README.md` (criterios) y `docs/reglas-concurso/informacion-elemental.md` (rúbrica), `docs/plataforma-deska/deska-paneles.md` (restricciones de panel).

## Idea

Agente que lee el estado de la máquina, recomienda qué optimizar y ejecuta solo acciones reversibles aprobadas por la persona. Nunca borra.

## Qué detecta

| Señal | Fuente de datos | Acción sugerida | Riesgo |
|---|---|---|---|
| Procesos que más CPU/RAM consumen | `/proc/<pid>/stat`, `/proc/<pid>/status` | Recomendar cerrar o reiniciar; no matar | Bajo, solo lectura |
| Procesos huérfanos (padre muerto, PPID 1 inesperado) | `/proc/<pid>/stat` | Listar con evidencia; el usuario decide | Medio |
| Zombies y ejecutables borrados (`exe` termina en `(deleted)`) | `/proc/<pid>/exe` | Reiniciar el servicio dueño | Bajo |
| Instaladores sueltos (`.rpm`, `.deb`, `.AppImage`, `.iso`, `.msi`, `.exe`) | `fd` en `~/Downloads` y similares | Verificar si el paquete ya está instalado (`rpm -qp`, `dpkg-deb -f`) y mover a cuarentena | Bajo si hay verificación |
| Cachés grandes (`~/.cache`, `/var/cache/libdnf5`) | `du` | Recomendar limpiar por carpeta, con lista | Medio: algunas cachés hacen lenta la siguiente sesión |

Medido hoy en esta máquina (solo lectura): no hay instaladores en `~/Downloads`; `~/Downloads` pesa 1.6 GB (videos, `.obj`, `.3mf`); `~/.cache` pesa 14 GB; no hay zombies ni ejecutables borrados. El valor real está en cachés y archivos grandes, no en instaladores. El agente debe reportar eso, no inventar hallazgos.

## Restricción que cambia el diseño

Un panel de Deska corre en sandbox sin sockets ni servidores locales (`docs/plataforma-deska/deska-paneles.md`, §1 y §5). El panel no puede leer `/proc` ni hablar con un CLI local. Por eso hacen falta dos piezas:

1. **Companion local (CLI en Python o Node):** escanea, genera un informe JSON y aplica solo acciones aprobadas. Es donde vive la lógica.
2. **Panel de Deska:** muestra el informe, pide aprobación y declara `agent.actions` de solo lectura y de recomendación.

Puente entre ambos: **no verificado**. Opciones:
- Panel con carga de archivo JSON generado por el CLI. Simple, pero el usuario hace un paso manual.
- Acciones del agente de Deska que ejecutan el CLI en la máquina del usuario. Depende de cómo corren las acciones de agente; hay que leer `https://deska.dev/docs/agents` antes de elegir.

## btop

btop no tiene API ni salida parseable. Sirve como visor para la persona en terminal, no como fuente de datos. La fuente es `/proc`, igual que la que usa btop.

## Reglas de seguridad (no negociables)

- Sin borrado. Lo que el agente "limpia" se mueve a `~/.deska-cuarentena/<fecha>/` con registro en JSON, y se restaura con un comando.
- Cada acción pasa por `--dry-run` primero y muestra la lista exacta.
- Nunca tocar procesos de sistema (PID 1, servicios de `systemd` activos, `mysqld` sin confirmación explícita).
- Nunca tocar `~/.codex`, `~/.claude`, bases de datos ni repos git.

## Encaje con la rúbrica

| Criterio | Pts | Cómo lo cubre |
|---|---|---|
| Resultado de punta a punta | 30 | Video: "Analizar" → "Liberar 3 GB sin riesgo" con cifras reales. |
| Los agentes hacen el trabajo | 25 | El agente mueve a cuarentena y escribe el registro (acción real, reversible). |
| Para el consumidor | 20 | Botones, sin comandos. La persona no programa y entiende el resumen. |
| Originalidad | 15 | Un optimizador que no borra y que prueba cada recomendación con evidencia de `/proc`. |
| Video y descripción | 10 | "Qué es, para quién, cómo funciona", en 2 minutos. |
| Extra Deska | +10 | Panel con acciones `read` y `write`; README con instalación. Acciones para otros agentes suman +3. |

## Alcance del hackathon (sábado 12, 12:00 p.m.)

Incluido:
- Companion que escanea procesos, cachés e instaladores, y genera informe JSON.
- Acción de cuarentena con registro y restauración.
- Panel mínimo que muestra el informe y dispara la acción.

Excluido (y por qué):
- Monitoreo en tiempo real: requiere un proceso residente; se agrega si hay tiempo.
- Limpieza de cachés por comando: riesgo medio; queda como recomendación con el comando, sin ejecución.
- Integración con btop: solo como referencia en el video.

## Siguientes pasos

1. Leer `https://deska.dev/docs/agents` y confirmar cómo corren las acciones.
2. Construir el companion en un solo archivo, con `--dry-run`.
3. Probar en esta máquina con el informe de arriba como caso de prueba.
