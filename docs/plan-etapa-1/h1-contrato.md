# Plan H1: contrato fijado y mergeado

Base: `docs/adr/0009-plan-etapa-1.md`, `docs/adr/0010-arquitectura-nucleo.md`, `docs/arquitectura/contrato-report-v1.md`.

## 1. Objetivo y cierre

Pasar `report@1` de Markdown a modelos Pydantic v2, generar `contracts/report_v1.schema.json` y probar que no deriva (0010, decisión 3).

Cierre: PR mergeado con CI verde y, en local:

```bash
cd core && uv run ruff check && uv run pytest tests/contract
```

## 2. Tareas

| id | Archivo(s) | Descripción | Aceptación | Depende de | Rol |
|---|---|---|---|---|---|
| T1 | `core/pyproject.toml`, `core/uv.lock`, `core/src/companion/__init__.py` | Proyecto uv con pydantic, pytest, ruff | `uv sync` y `uv run ruff check` pasan | ninguna | Haiku |
| T2 | `core/src/companion/contract/report_v1.py` | Modelos de todos los campos de `report@1` | Campo `schema` con alias (choca con `BaseModel.schema`); `Literal["report@1"]`; enums `so`, `tipo`, `riesgo` | T1 | Sonnet |
| T3 | `core/src/companion/contract/api_v1.py` | Cuerpos de `plan`, `apply`, `restore`, `quarantine` y error | Los ejemplos JSON del contrato se parsean sin error | T1 | Sonnet (paralelo con T2) |
| T4 | `core/src/companion/contract/export.py` | Script que escribe `report_v1.schema.json` y `api_v1.schema.json` con `by_alias=True` | Dos ejecuciones dan archivos idénticos | T2, T3 | Haiku |
| T5 | `contracts/report_v1.schema.json`, `contracts/api_v1.schema.json` | Esquemas generados por T4 y versionados | Generados, no editados a mano | T4 | Haiku |
| T6 | `core/tests/contract/test_report_v1.py` | Ejemplos del contrato validan; esquema regenerado igual al versionado | Falla si un campo cambia sin subir versión o con `schema: "report@2"` | T5 | Codex gpt-5.6-luna |
| T7 | `core/tests/contract/test_api_v1.py` | Cuerpos y formato de error | `apply` sin `confirmar` no valida; 6 códigos de error | T3 | Haiku (paralelo con T4 a T6) |
| T8 | `.github/workflows/ci.yml` | Job `contrato-dominio` en ubuntu: ruff y pytest | El job corre en el PR y queda verde | T6, T7 | Sonnet |
| T9 | Revisión del PR | Markdown y modelos coinciden campo a campo | Sin diferencias; sección 5 comprobada | T8 | Opus alto |

Paralelo: T2 con T3; T4→T5→T6 con T7.

## 3. Bloqueos

| Decisión | ¿Bloquea H1? | Por qué |
|---|---|---|
| Versión de Python (`docs/arquitectura/especificacion-backend.md`, sección 9) | Sí, a T1 | **Decidido: 3.12.** `requires-python` va en `pyproject.toml`; `uv` la descarga, porque en local solo hay 3.14 y 3.15 |
| Lista protegida | No | Regla de dominio (H3); el contrato solo expone el código `ruta_protegida` |
| Herramienta de zod (`docs/adr/0011-arquitectura-frontend.md`, alternativa 2) | No | `ui/` no entra en H1; se decide en H5 |
| Esquema de los cuerpos de la API | **Decidido en H1:** `contracts/api_v1.schema.json`, aparte de `report_v1.schema.json` | Así lo eligió el usuario. La UI necesita tipos de `plan` y `apply` en H5; 0011 descarta OpenAPI |

## 4. Fuera de H1

- Sensores, dominio y API FastAPI (H2 a H4).
- `ui/`, tipos TypeScript y zod (H5).
- Matriz de SO y PyInstaller (H6).

## 5. Riesgo principal

Pydantic emite `anyOf` con `null` y `$defs` que el generador de TypeScript podría no aceptar; descubrirlo en H5 forzaría `report@2`. Mitigación: en T9 el validador corre una vez `bunx json-schema-to-typescript contracts/report_v1.schema.json` sin guardar el resultado; si falla, se corrige el modelo antes del merge.
