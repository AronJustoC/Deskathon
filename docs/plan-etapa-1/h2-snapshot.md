# Plan H2: snapshot del sistema

Base: `docs/adr/0009-plan-etapa-1.md` (fila H2), `docs/adr/0010-arquitectura-nucleo.md` (decisiones 2, 4 y 5), `docs/arquitectura/contrato-report-v1.md` (campos y reglas de `cpu_porcentaje`), `docs/arquitectura/especificacion-backend.md` (secciones 2 y 5).

## 1. Objetivo y cierre

`GET /api/v1/snapshot` devuelve un `report@1` válido con CPU, RAM, disco y procesos reales. El sensor va detrás de un puerto (`SensorPort`); psutil solo vive en el adaptador.

Cierre: en local, `cd core && uv run ruff check && uv run pytest tests/domain tests/api` pasa, y el endpoint responde en `127.0.0.1`.

## 2. Tareas

| id | Archivo(s) | Descripción | Aceptación | Depende de | Rol |
|---|---|---|---|---|---|
| S1 | `core/pyproject.toml`, `core/uv.lock` | Añadir `fastapi`, `psutil`; `httpx` como dev para `TestClient` | `uv sync --locked` y `uv run ruff check` pasan | H1 | Haiku |
| S2 | `core/src/companion/application/ports.py` | `SensorPort` (Protocol): CPU, RAM, disco y procesos top; cada lectura puede devolver `None` con su razón | Protocol tipado; sin importar psutil | S1 | Sonnet |
| S3 | `core/src/companion/adapters/sensor_psutil.py` | `PsutilSensor` implementa `SensorPort`. CPU con dos muestras: la primera se descarta y el campo queda `null` con razón `sin_muestra_previa`. `AccessDenied` da `null` con razón `acceso_denegado` | Implementa el puerto; sin lógica de negocio | S2 | Sonnet |
| S4 | `core/src/companion/application/analizar_sistema.py` | Caso de uso `AnalizarSistema`: recibe un `SensorPort` y arma un `ReportV1` (`generado_en` UTC, `report_id` nuevo, `so` según plataforma, `no_disponible` completo) | Sin psutil; el resultado valida como `ReportV1` | S2 | Sonnet |
| S5 | `core/src/companion/api/app.py` | FastAPI con `GET /api/v1/snapshot`; arranque ligado a `127.0.0.1`; errores con la forma `ErrorBody` | Responde 200 con `ReportV1`; errores según `ErrorBody` | S3, S4 | Sonnet |
| S6 | `core/tests/domain/test_analizar_sistema.py` | Con un `SensorPort` falso: campos `null` y `no_disponible` correctos; CPU de la primera muestra `null` | `pytest tests/domain` pasa | S4 | Haiku |
| S7 | `core/tests/api/test_snapshot.py` | `TestClient`: 200 y validación contra `ReportV1`; ruta inexistente da error con forma `ErrorBody` | `pytest tests/api` pasa | S5 | Haiku |
| S8 | Revisión de H2 | Campo por campo contra el contrato; reglas de CPU y `no_disponible` | Sin diferencias | S6, S7 | Opus, esfuerzo medio |

Paralelo: S3 y S4 en paralelo (ambos dependen de S2). S6 con S5. S7 después de S5.

## 3. Bloqueos

| Decisión | Estado | Por qué |
|---|---|---|
| Campos de identidad no nulos (H1) | Decidido: no nulos | Corrección del contrato en PR aparte (`docs/contrato-identidad`). El modelo ya era no nulo |
| Ruta del `machine_id` local | Decidido: `~/.config/companion/machine_id` | Se crea una vez con uuid4 y se reutiliza. Reemplaza la variable `COMPANION_MACHINE_ID` |
| Errores 404 y 422 de FastAPI | Decidido: fuera del contrato | Son respuestas del framework, no de la API. La UI solo llama a rutas que existen. Sin código nuevo en `CodigoError` |
| Adaptador psutil en CI | No bloquea | Solo corre en la matriz de SO (H6), según la decisión 5 de ADR 0010 |

## 4. Fuera de H2

- Recomendaciones y cuarentena (H3).
- Restauración (H4).
- `GET /api/v1/stream` (SSE).
- Matriz de SO y PyInstaller (H6).
- Lista protegida y reglas de dominio (H3).

## 5. Riesgo principal

`cpu_porcentaje` necesita dos muestras. El primer snapshot de un proceso nuevo siempre trae CPU `null`. Mitigación: el contrato ya lo fija con la razón `sin_muestra_previa`; las pruebas de S6 lo cubren.
