# PenguinOps de recursos

**Agentes para todos.** PenguinOps revisa cómo está tu computadora, explica qué ocupa espacio y propone qué liberar. Un asistente de IA (opcional, con tu permiso) analiza un resumen del equipo; tú apruebas cada acción y el núcleo la ejecuta de forma reversible. Nunca borra nada.

Hackathon: [Deskathon](https://deskathon.deska.dev/), tema "Agentes para todos". Equipo: _(completar)_.

| Entregable | Enlace |
|---|---|
| Repo (público, en `main`) | https://github.com/AronJustoC/PenguinOps |
| Video (2 min o menos, sin login) | _(pendiente: aún no grabado)_ |
| Enlace para probarlo | _(pendiente: no hay URL pública; se prueba en local, ver abajo)_ |
| Panel de Deska (+10) | _(pendiente: aún no hay `panel.json`)_ |

## Qué problema resuelve

Una computadora llena se vuelve lenta, y la mayoría no sabe qué borrar ni se atreve. Las herramientas actuales muestran números o comandos. PenguinOps hace el trabajo completo:

1. **Analiza** CPU, RAM, disco y procesos, y las cachés, instaladores y archivos grandes que se pueden liberar.
2. **Propone** acciones con evidencia: ruta exacta, tamaño y motivo.
3. **Ejecuta** solo lo que apruebas: mueve a cuarentena y anota un registro.
4. **Restaura** cualquier elemento con `companion restore <id>` si cambias de opinión.

Para quién: personas que no programan. La interfaz usa botones y lenguaje normal; no hace falta escribir comandos para usarla.

## Resultado de punta a punta

> Analizar → revisar propuestas → aprobar → mover a cuarentena con registro → restaurar.

Cifra medida (espacio liberado antes y después de aplicar): _(pendiente: se mide al grabar el video)_.

## Qué hacen los agentes

Hay dos capas de decisión, y ambas pasan por el núcleo local:

- **Lectura (sensores):** mide CPU, RAM, disco y procesos con `psutil`. No cambia nada.
- **Clasificador por reglas (siempre activo):** agrupa cachés, instaladores (`.deb`, `.rpm`, `.AppImage`, `.iso`, `.msi`, `.exe`…) y archivos grandes según reglas de riesgo. Funciona sin IA.
- **Asistente de IA (opcional):** la persona elige un harness instalado en su equipo (`claude`, `codex`, `gemini` o `agy`). El núcleo lo ejecuta por su CLI en modo no interactivo (para Claude: `claude -p --output-format stream-json --verbose`). Recibe solo métricas, nombres de procesos e ids: las rutas de usuario se sustituyen por `[ruta]` antes de enviarse. Su respuesta se valida contra el contrato `analisis@1`; una propuesta que no corresponde a un id real del snapshot se descarta. Si el asistente falla, la UI muestra las recomendaciones por reglas.
- **Acción:** el núcleo mueve a cuarentena solo lo aprobado. Nada se borra.

Antes del primer análisis con asistente, la UI pide consentimiento y explica qué se envía.

## Seguridad y control

- **Sin borrado:** lo aprobado va a la cuarentena (`~/.local/share/companion/cuarentena` en Linux, `~/Library/Application Support/companion/cuarentena` en macOS; respeta `XDG_DATA_HOME`). Cada elemento tiene un registro y se restaura con `companion restore <id>`.
- **Aprobación obligatoria:** nada se mueve sin que lo apruebes.
- **Solo local:** la API escucha en `127.0.0.1:8765`.
- **Entorno mínimo para el asistente:** el CLI recibe solo `PATH`, `HOME`, `LANG`, variables de configuración y las claves de API necesarias; el resto del entorno no pasa.

## Instalación de la demo

Requisitos:

- Python 3.12 o superior y [uv](https://docs.astral.sh/uv/).
- [Bun](https://bun.sh) para compilar la interfaz.
- Opcional, para el análisis con asistente: al menos uno de `claude`, `codex`, `gemini` o `agy` instalado y con sesión iniciada. Sin ninguno, la app funciona con reglas.

Pasos (Linux o macOS):

```bash
git clone https://github.com/AronJustoC/PenguinOps.git
cd PenguinOps

# 1. Compilar la interfaz (el núcleo sirve ui/dist/)
cd ui
bun install
bun run build
cd ..

# 2. Instalar el núcleo
cd core
uv sync --locked

# 3. Arrancar y abrir el navegador en http://127.0.0.1:8765
uv run penguin
```

`uv run penguin` arranca el núcleo y abre el navegador. Alternativa sin abrirlo: `uv run python -m companion.api`.

Comandos útiles del núcleo:

```bash
uv run companion quarantine        # lista lo que hay en cuarentena
uv run companion restore <id>      # restaura un elemento
```

Desarrollo de la interfaz con recarga en caliente: en `ui/`, `bun run dev` (puerto 5173). Necesita el núcleo corriendo en 8765.

Pruebas (lo que corre el CI):

```bash
cd core && uv run ruff check && uv run pytest tests/contract
cd ui && bun run test && bunx tsc -b
```

Si el dashboard muestra "La versión del panel no es compatible", el núcleo no está corriendo o sirve un `ui/dist/` distinto: vuelve a ejecutar `bun run build` y arranca el núcleo.

## Video (plan, aún no grabado)

| Tiempo | Contenido |
|---|---|
| 0:00 | Para quién y qué problema |
| 0:10 | Flujo en vivo en `127.0.0.1` (hasta que haya URL pública) |
| 1:10 | Reglas + asistente de IA con consentimiento; validación de su respuesta |
| 1:35 | Un número medido: GB antes y después de aplicar _(pendiente)_ |
| 1:50 | Repo y URL en pantalla |

## Instalar como panel de Deska

_Pendiente: aún no hay `panel.json`. Se documenta cuando el panel esté integrado (criterio extra de +10)._

## Arquitectura

![Arquitectura de PenguinOps: la persona aprueba en la UI, el núcleo local mide, clasifica, consulta opcionalmente al asistente y mueve a cuarentena solo lo aprobado](docs/img/arquitectura-penguinops.svg)

Diagrama generado con Archify. Verificado con comprobaciones automáticas; no revisado visualmente.

Versión en Mermaid:

```mermaid
flowchart LR
    P([Persona<br/>aprueba cada acción]) --> UI
    subgraph Maquina[Núcleo por máquina · 127.0.0.1]
        UI[UI del navegador<br/>React + Vite] -->|API HTTP + SSE| N[Núcleo<br/>Python FastAPI]
        N --> S[Sensores psutil]
        N --> A[Clasificador por reglas]
        N --> L[Asistente vía CLI<br/>claude · codex · gemini · agy]
        N --> C[(Cuarentena<br/>nunca se borra)]
    end
    N -. fase 2 .-> R[Núcleo remoto<br/>mismo contrato]
```

Decisiones que sostienen el diseño (en `docs/adr/`): [ADR 0004](docs/adr/0004-agente-recursos.md) (recomienda y actúa solo con aprobación), [ADR 0005](docs/adr/0005-penguinops-local-remoto.md) (local primero), [ADR 0006](docs/adr/0006-stack-frontend-escalable.md) y [ADR 0007](docs/adr/0007-arquitectura-tipo-t3.md) (frontend).

Capas del núcleo: `domain` no importa nada externo; `application` usa `ports`; `adapters` implementan los puertos; `api` (FastAPI) llama a `application`.

## Qué hay en el repo

| Carpeta | Contenido |
|---|---|
| `core/` | Núcleo Python FastAPI, CLI `companion` y lanzador `penguin` |
| `ui/` | Dashboard React + Vite + Tailwind |
| `docs/` | Reglas del concurso, arquitectura, ADR |
| `.github/workflows/` | CI: contrato, pruebas y binarios para Linux, Windows y macOS |

## Criterios del concurso

| Criterio | Pts | Cómo lo cubrimos |
|---|---|---|
| Resultado de punta a punta | 30 | Flujo completo en el video, con una cifra medida _(pendiente)_ |
| Los agentes hacen el trabajo | 25 | Asistente de IA que propone; el núcleo ejecuta acciones reales y reversibles con aprobación |
| Para el consumidor | 20 | Botones y lenguaje normal; el asistente es opcional |
| Originalidad | 15 | Asistente que propone, validación de su salida y ejecución solo con aprobación; no es un chat ni un limpiador que borra |
| Video y descripción | 10 | Qué es, para quién, cómo funciona |
| Extra: integrado a Deska | +10 | Pendiente |

## Descripción (5 partes, para el formulario de entrega)

1. **Qué resuelve:** Una computadora llena se vuelve lenta y la mayoría no sabe qué borrar. PenguinOps revisa la máquina, explica qué ocupa espacio y propone liberar lo seguro, sin borrar nada.
2. **Para quién:** Personas que no programan. Se abre en el navegador, se pulsa Analizar y se lee un resumen con botones. Cada propuesta muestra la ruta exacta, el tamaño y el motivo.
3. **Cómo se usa:** 1) Analizar. 2) Revisar las propuestas con su evidencia. 3) Aprobar las que quieras. 4) PenguinOps las mueve a cuarentena y anota un registro. 5) Si cambias de opinión, restauras el elemento.
4. **Qué hacen los agentes:** Un agente de lectura mide el equipo. Un clasificador por reglas agrupa lo liberable. Un asistente de IA opcional, con tu consentimiento, propone acciones a partir de métricas sin rutas; sus propuestas se validan y el núcleo solo mueve lo que apruebas.
5. **Qué lo hace distinto:** No es un chat ni un limpiador que borra. La IA propone, pero no actúa sin permiso, y todo es reversible. Repo público con historial desde el primer día.

## Equipo

_(completar nombres y sede)_
