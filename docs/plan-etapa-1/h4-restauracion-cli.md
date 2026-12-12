# Plan H4: restauración con un comando (CLI y prueba en Linux)

Base: `docs/adr/0009-plan-etapa-1.md` (fila H4), `docs/adr/0008-decisiones-grilling-mvp.md` (decisiones 1, 8 y 13), `docs/plan-etapa-1/h3-recomendaciones-cuarentena.md` (decisiones P1, P10, P11).

## 1. Objetivo y cierre

Exponer un CLI (`companion`) que permita listar la cuarentena y restaurar un elemento con un solo comando sin levantar el servidor HTTP:

- Script de entrada en `core/pyproject.toml` bajo `[project.scripts]`: `companion = "companion.cli:main"`.
- Subcomandos:
  - `companion quarantine` (alias `list`): lista los elementos en cuarentena (`id_cuarentena`, tamaño, fecha, `ruta_original`) y el total en cuarentena, o indica que está vacía.
  - `companion restore <id_cuarentena>`: restaura el elemento indicado e imprime `ruta_restaurada`.
- Reutilización estricta: usa `RestaurarElemento`, `ListarCuarentena`, `FsQuarantine` y `raiz_cuarentena_por_defecto()`, sin duplicar lógica ni tocar `companion/domain/`.
- Sin dependencias nuevas: implementado con `argparse` de la biblioteca estándar y sin importar `fastapi` ni `uvicorn`.
- Aislamiento de pruebas: ninguna prueba toca el disco real ni el `HOME` de la persona (usa `conftest.py` y `tmp_path`).

Cierre verificable en `core/`:

```bash
uv run ruff check src tests && uv run ruff format --check src tests && uv run pytest tests -q
```

Más prueba real del entrypoint CLI en Linux con `HOME` aislado (`mktemp -d`), verificando `uv run companion quarantine` y `uv run companion restore <id_cuarentena>`.

## 2. Tareas

| id | Archivo(s) | Descripción | Aceptación | Depende de | Rol |
|---|---|---|---|---|---|
| T0 | `core/src/companion/adapters/cuarentena_fs.py`, `core/src/companion/api/__main__.py` | Mover `raiz_cuarentena_por_defecto()` a `adapters/cuarentena_fs.py` (y re-exportarla en `api/__main__.py` para mantener compatibilidad) para que el CLI no importe `fastapi` ni `uvicorn` | `from companion.adapters.cuarentena_fs import raiz_cuarentena_por_defecto` funciona sin cargar `fastapi` ni `uvicorn`; `api/__main__.py` sigue funcionando sin cambios | — | Ejecutor ligero |
| T1 | `core/src/companion/cli.py`, `core/pyproject.toml` | Implementar `main(argv=None)` con `argparse`: subcomandos `quarantine` (alias `list`) y `restore <id_cuarentena>`, conectados a `FsQuarantine(raiz_cuarentena_por_defecto())`, `ListarCuarentena` y `RestaurarElemento`. Capturar `ErrorAplicacion` para imprimir en `stderr` y salir con código `1`. Registrar `companion = "companion.cli:main"` en `[project.scripts]` | `uv run companion --help` muestra `quarantine` y `restore`; `quarantine` lista o indica vacía; `restore <id>` restaura e imprime `ruta_restaurada`; `id` inexistente sale con código `1` y mensaje en `stderr` | T0 | Ejecutor medio |
| T2 | `core/tests/test_cli.py` | Pruebas del CLI con `tmp_path` y `HOME` aislado (`conftest.py`): listar cuarentena vacía, listar con elementos, restaurar un elemento verificando contenido idéntico en la ruta original, y error al restaurar un `id_cuarentena` desconocido (código `1` y `stderr`) | `uv run pytest tests/test_cli.py -q` pasa al 100% sin tocar el `HOME` real | T1 | Ejecutor medio |
| T3 | Revisión y cierre de H4 | Ejecutar `ruff check`, `ruff format --check` y `pytest tests -q` en `core/`, más prueba real del entrypoint `uv run companion` en Linux usando un `HOME` temporal (`mktemp -d`) | Checks de ruff y pytest en verde; el entrypoint `companion` ejecuta en Linux sin levantar HTTP y restaura correctamente | T2 | Validador |

Olas:

1. `T0`
2. `T1`
3. `T2`
4. `T3`

## 3. Bloqueos

Sin bloqueos abiertos.

- Decisión menor resuelta de forma conservadora: `companion quarantine` como subcomando principal (alineado con `GET /api/v1/quarantine`) y `list` como alias en `argparse`.

## 4. Fuera de H4

- Subcomandos CLI para `snapshot`, `plan` o `apply`.
- Vaciar la cuarentena desde CLI (ADR 0008, decisión 8: la persona la vacía a mano).
- Empaquetado PyInstaller y matriz de runners Windows/macOS (H6).
- SSE y UI en vivo (H5).

## 5. Riesgo principal

Que el CLI arrastre `fastapi`/`uvicorn` al importar `api/__main__.py`, o que alguna prueba sin aislamiento lea o modifique `~/.local/share/companion/cuarentena` real. Mitigación: `T0` desacopla `raiz_cuarentena_por_defecto()` en `adapters/cuarentena_fs.py`, y `T2` ejecuta bajo el fixture `autouse` de `conftest.py` con `HOME` en `tmp_path`.
