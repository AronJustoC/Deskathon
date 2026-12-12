# Especificación del backend (etapa 1)

Estado: 2026-12-11. Decisiones en ADR 0010. Contrato en `docs/arquitectura/contrato-report-v1.md`. Marca **[nuestra]** = decisión de este documento, ausente de ADR 0007.

## 1. Estructura

```
.
├── contracts/report_v1.schema.json
├── core/
│   ├── src/companion/{domain,application,ports,adapters,api}
│   └── tests/{domain,contract,api}
├── ui/
├── docs/
└── .github/workflows/ci.yml
```

## 2. Capas y puertos

Regla: `domain` no importa nada externo. `application` usa `ports`. `adapters` implementan `ports`. `api` (FastAPI) llama a `application`.

La resolución de rutas (`realpath`) va en un adaptador (`FsPathResolver`); el dominio solo compara rutas ya resueltas. La detección de repos git y bases de datos también va en el adaptador.

| Puerto | Función | Adaptador |
|---|---|---|
| SensorPort | Snapshot de CPU, RAM, disco y procesos | PsutilSensor |
| QuarantinePort | Mover, restaurar, listar | FsQuarantine |
| ProcessInspectorPort | Procesos con el archivo abierto y sus hijos | PsutilInspector |
| ReportStorePort | Guardar el último informe | JsonReportStore |
| ClockPort | Hora actual | reloj del sistema |
| IdGeneratorPort | UUID | uuid4 |
| PathResolverPort | Resolver rutas (`realpath`), detectar repos git y bases de datos | FsPathResolver |
| DirectoryScannerPort | Buscar elementos mayores a 500 MB | FsDirectoryScanner |
| PlanStorePort | Guardar planes y su `plan_id` vigente | JsonPlanStore |
| MachineIdentityPort | `machine_id` persistente | FileMachineIdentity |

Adaptadores de entrada: FastAPI adapter y SSE adapter.

## 3. Dominio

Entidades: `Recommendation`, `Plan`, `PlanItem`, `QuarantineEntry`.

Reglas:
- Umbral: 500 MB (0008, decisión 15).
- Lista blanca de cachés regenerables (miniaturas, pip, npm).
- Lista protegida: PID 1, servicios del sistema, `~/.ssh`, `~/.claude`, `~/.codex`, repos git, bases de datos, mysqld.
- Nunca borrar: solo mover a cuarentena.

Cuarentena (0008):
- Entran instaladores, archivos grandes de Descargas y cachés de lista blanca (decisión 7).
- Nunca se borra sola; la persona la vacía a mano (decisión 8).
- Las consecuencias cubren solo lo abierto ahora (decisión 19).
- Sin VRAM (decisión 2).

## 4. Casos de uso

AnalyzeSystem, BuildPlan, ApplyPlan, RestoreItem, ListQuarantine.

## 5. API

| Método | Ruta | Caso de uso |
|---|---|---|
| GET | `/api/v1/snapshot` | AnalyzeSystem |
| GET | `/api/v1/stream` | AnalyzeSystem (SSE, 1 a 2 s) |
| POST | `/api/v1/plan` | BuildPlan |
| POST | `/api/v1/apply` | ApplyPlan |
| POST | `/api/v1/restore` | RestoreItem |
| GET | `/api/v1/quarantine` | ListQuarantine |
| POST | `/api/v1/explain` | Stub (`no_implementado`) |

**[nuestra]** El contrato solo dice 400 para `apply` sin confirmar. Formato único de error:

```json
{"error": {"codigo": "plan_no_encontrado", "mensaje": "...", "detalle": {}}}
```

**[nuestra]** Los 7 códigos son decisión nuestra, no solo `accion_no_confirmada`: `plan_no_encontrado`, `elemento_no_encontrado`, `ruta_protegida`, `accion_no_confirmada`, `acceso_denegado`, `fuera_de_disco`, `no_implementado`.

**[nuestra]** `apply` sin `confirmar: true` pasa de "400 sin cuerpo definido" a `accion_no_confirmada`. Fallo parcial: un elemento con error va en `resultados` con `estado: error`; la respuesta global sigue siendo 200.

## 6. Seguridad

Según ADR 0007 / idea-final:
- Bind `127.0.0.1` por defecto.
- Emparejamiento de un solo uso.
- Validación de la cabecera `Host`.
- Sin `shell=True`.

**[nuestra]**:
- Cookie de sesión `HttpOnly` y `SameSite=Strict`.
- El PID se revalida con `create_time` antes de cualquier acción de proceso. La etapa 1 no cierra procesos; la regla queda lista para la etapa siguiente.
- Las rutas del plan se resuelven (`realpath`) en el adaptador `FsPathResolver`; `domain` compara con la lista protegida solo rutas ya resueltas, no `api`.
- `apply` solo acepta `plan_id` generado por el servidor y vigente.

## 7. Pruebas

| Capa | Qué se prueba | SO |
|---|---|---|
| domain | Umbral, lista blanca, lista protegida, entidades | no |
| application | Casos de uso con puertos falsos, fallo parcial | no |
| contract | Ejemplos de `report@1` validan contra el JSON Schema; falla si el esquema cambia sin subir versión | no |
| api | Endpoints con `TestClient`, formato de error, `confirmar` | no |
| adapters | Sensores y cuarentena reales | sí, solo matriz |

**[nuestra]** El test de contrato compara los esquemas generados con `report_v1.schema.json` y `api_v1.schema.json` versionados: si difieren y `schema` sigue en `report@1`, falla.

## 8. CI

- Job `contrato-dominio` (ubuntu): ruff, pytest en `domain`, `application`, `contract`, `api`, y comprobación de tipos generados.
- Job `empaquetado` (matriz ubuntu, windows, macos): pruebas de adaptadores y arranque del binario. Fuera de la etapa de dominio.

## 9. Python

**Decidido: Python 3.12.** `requires-python` en `core/pyproject.toml`; `uv` descarga el intérprete.

## 10. No verificado

- Que PyInstaller empaquete bien en Windows y macOS.
- `open_files()` en macOS (runner) y `AccessDenied` con procesos ajenos.
- Generación de tipos TypeScript desde el esquema en CI.
- Atomicidad de la cuarentena en discos distintos (cae a copia).
- Nombres exactos de los jobs y de los archivos de CI: son propuesta.

## Decisiones nuevas a confirmar con el equipo

- Contenido de la lista protegida: `~/.ssh`, `~/.claude`, `~/.codex`, repos git, bases de datos, mysqld, PID 1.
- Monorepo.
- Arquitectura hexagonal.
- uv y ruff.
- Fallo parcial con respuesta 200.
- Códigos de error.
- Python 3.12.
