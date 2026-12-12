# Plan H3: recomendaciones y cuarentena

Base: `docs/adr/0008-decisiones-grilling-mvp.md` (decisiones 1, 7, 8, 15, 16, 17 y 19), `docs/adr/0009-plan-etapa-1.md` (fila H3), `docs/adr/0010-arquitectura-nucleo.md` (decisiones 2, 5 y 6), `docs/arquitectura/contrato-report-v1.md` (reglas, endpoints y cuerpos), `docs/arquitectura/especificacion-backend.md` (secciones 2 a 7).

## 1. Objetivo y cierre

Hoy `GET /api/v1/snapshot` devuelve `recomendaciones: null` y `cuarentena: null`. H3 los llena y abre el ciclo de cuarentena:

- `recomendaciones[]`: tipos `cache`, `instalador` y `archivo_grande`, umbral de 500 MB, `riesgo`, `beneficio_texto`, `riesgo_texto` y `consecuencias` con los procesos que tienen el elemento abierto ahora.
- `cuarentena`: `bytes_en_cuarentena` y `elementos` leídos del registro.
- `POST /api/v1/plan`, `POST /api/v1/apply`, `POST /api/v1/restore` y `GET /api/v1/quarantine` con los cuerpos de `core/src/companion/contract/api_v1.py`. Errores con `ErrorBody` y `CodigoError`.

Reglas que no se negocian: nunca se borra, solo se mueve (0008, decisión 1). La cuarentena nunca se vacía sola (decisión 8). Registro JSON. Las rutas se resuelven (`realpath`) en un adaptador y el dominio las compara con la lista protegida (especificación, sección 6). Fallo parcial en `apply`: 200 con `estado: error` por elemento (0010, decisión 6).

Arquitectura (0010, decisión 2): reglas en `companion/domain` (sin SO ni Pydantic), casos de uso en `companion/application`, puertos en `application/ports.py`, sistema de archivos y psutil solo en `companion/adapters`, HTTP solo en `companion/api`. Se reutilizan `SensorPort`, `AnalizarSistema`, `crear_app`, `ApiError` y los modelos del contrato. El contrato suma `elemento_no_encontrado` en `CodigoError` (PR aparte de P11).

Cierre: cada tarea y el conjunto pasan en `core/`:

```bash
uv run ruff check src tests && uv run ruff format --check src tests && uv run pytest tests -q
```

Además, con puertos falsos y `tmp_path`: el snapshot trae `recomendaciones` como lista y `cuarentena` no nula; el ciclo `plan` → `apply` → `quarantine` → `restore` deja el archivo en su ruta original con el mismo contenido; y nada se borra en ningún paso. Ninguna prueba toca el disco real ni el `HOME` de la persona.

## 2. Tareas

| id | Archivo(s) | Descripción | Aceptación | Depende de | Rol |
|---|---|---|---|---|---|
| T0 | `core/tests/conftest.py` | Fixture `autouse` que apunta `HOME` y `USERPROFILE` a `tmp_path`, para que ninguna prueba alcance el disco real por accidente | `test_home_aislado`: `Path.home()` dentro de una prueba está bajo `tmp_path`. La suite actual sigue verde | H2 | Ejecutor Haiku |
| T1 | `core/src/companion/domain/__init__.py`, `core/src/companion/domain/reglas.py`, `core/tests/domain/test_reglas.py` | Reglas puras: `UMBRAL_BYTES` (P15); `es_protegida(ruta_resuelta, home, raiz_cuarentena, es_repo_git, es_bd)` con la lista de la especificación, sección 3 (P3), más la raíz de cuarentena; `clasificar(origen, nombre)` da `cache`, `instalador` o `archivo_grande` (P7); `id_recomendacion(tipo, ruta_resuelta)` (P4). Sin importar `os`, `psutil`, FastAPI ni Pydantic | Pruebas: 499 MB no recomienda y 500 MB sí; `~/.ssh/x`, `~/.claude`, `~/.codex`, una ruta con `es_repo_git=True` y la raíz de cuarentena dan protegida; `.deb` en Descargas da `instalador` y `.mkv` da `archivo_grande`; el mismo `(tipo, ruta)` da el mismo id en dos llamadas y otra ruta da otro id. `rg -n "import (os\|psutil\|fastapi\|pydantic)" src/companion/domain` no encuentra nada | H2 | Ejecutor Sonnet |
| T2 | `core/src/companion/domain/textos.py`, `core/tests/domain/test_textos.py` | `riesgo(tipo, n_procesos_abiertos: int \| None)` y `textos(tipo, tamano_bytes, nombre)` → `(beneficio_texto, riesgo_texto)`, una frase cada uno, con el tamaño en GB (0008, decisión 16; P8). `None` en procesos significa consecuencias desconocidas (P9) | Pruebas por tipo: riesgo esperado según P8; con procesos abiertos sube a `alto`; con `None` no baja de `medio`; los textos no están vacíos y contienen el tamaño ("2 GB" para 2 147 483 648) | H2 | Ejecutor Haiku |
| T3 | `core/src/companion/application/ports.py`, `core/src/companion/application/errores.py` | Puertos nuevos junto a `SensorPort`: `DirectoryScannerPort.candidatos() -> LecturaCandidatos` (ruta, tamaño, `es_dir`, origen `cache` o `descargas`, razón si falla); `PathResolverPort` (`resolver`, `es_repo_git`, `es_bd`); `ProcessInspectorPort.abiertos(rutas) -> dict[ruta, LecturaConsecuencias]` (lista de `(pid, nombre)` o `None` con razón); `QuarantinePort` (`destino(plan_id, rec_id)`, `mover(origen, destino) -> EntradaCuarentena`, `restaurar(id_cuarentena) -> str`, `listar()`). `errores.py`: `ErrorAplicacion(codigo: CodigoError, mensaje, detalle)` | Solo `Protocol` y `dataclass(frozen=True)`; sin `os` ni psutil. `QuarantinePort` no tiene método de borrado. Los tests de H2 siguen verdes | H2 | Ejecutor Sonnet |
| T4 | `core/src/companion/adapters/fs_escaner.py`, `core/tests/adapters/test_fs_escaner.py` | `FsDirectoryScanner(raices_cache, raiz_descargas)` y `FsPathResolver`. Tamaño de carpeta con `os.scandir` sin seguir enlaces; Descargas solo archivos (P7); rutas con `realpath`; `es_repo_git` busca `.git` en la ruta o sus ancestros; `es_bd` según P3. Las raíces por SO salen de una función aparte (P6). Tope de tiempo según P12 | Con `tmp_path`: una caché de 600 MB (archivos dispersos con `truncate`) sale como candidato y una de 100 MB también (el umbral es del dominio); un enlace simbólico a otra carpeta no suma su tamaño; un archivo dentro de una carpeta con `.git` da `es_repo_git=True`; una raíz inexistente no lanza y deja razón | T3 | Ejecutor Sonnet |
| T5 | `core/src/companion/adapters/inspector_psutil.py`, `core/tests/adapters/test_inspector_psutil.py` | `PsutilInspector`: una sola pasada por `psutil.process_iter`, `open_files()` y coincidencia por prefijo para carpetas (contrato, reglas). `AccessDenied` según P9. Nunca lanza hacia afuera | Con `psutil.process_iter` sustituido por `monkeypatch` (como `test_sensor_psutil.py`): un proceso con `/c/pip/x` abierto aparece para la ruta `/c/pip`; `/c/pipx/y` no aparece (prefijo con separador); `AccessDenied` da el resultado que fija P9; `NoSuchProcess` se ignora | T3 | Ejecutor Sonnet |
| T6 | `core/src/companion/adapters/cuarentena_fs.py`, `core/tests/adapters/test_cuarentena_fs.py` | `FsQuarantine(raiz)`: `mover` con `shutil.move` y registro en `<raiz>/registro.json` (escritura atómica: archivo temporal y `os.replace`); si el registro falla, devuelve el elemento a su origen. `restaurar` crea los padres que falten y nunca sobrescribe (P10). `listar` lee el registro. Lock global. Ningún método borra datos de la persona. Entre volúmenes y espacio insuficiente según P13 | Con `tmp_path`: mover y restaurar un archivo y una carpeta deja el contenido idéntico (hash); `registro.json` refleja cada paso y sobrevive a una instancia nueva; con la ruta original ocupada se aplica P10 sin pérdida; un `os.replace` que falla (monkeypatch) deja el origen intacto; `id_cuarentena` desconocido lanza `ErrorAplicacion` con el código de P11 | T3 | Ejecutor Sonnet |
| T7 | `core/src/companion/application/analizar_sistema.py`, `core/tests/application/test_recomendaciones.py` | `AnalizarSistema(sensor, escaner=None, rutas=None, inspector=None, cuarentena=None)`: sin los nuevos puertos se comporta como en H2. Con ellos llena `recomendaciones` (candidatos sobre el umbral, no protegidos, con consecuencias y textos de T1 y T2) y `cuarentena` desde `listar()`. Si falta un dato: `null` y razón en `no_disponible` con la clave del contrato (`recomendaciones[<id>].consecuencias`) | Con puertos falsos: candidato de 600 MB sale y el de 100 MB no; candidato protegido no sale; consecuencias `None` deja `null` y la clave `recomendaciones[<id>].consecuencias`; cuarentena con 2 elementos suma bytes y cuenta 2; el informe valida como `ReportV1`. `tests/domain/test_analizar_sistema.py` sigue verde sin cambios | T1, T2, T3 | Ejecutor Sonnet |
| T8 | `core/src/companion/application/planificar.py`, `core/tests/application/test_planificar.py` | `ConstruirPlan`: resuelve ids según P5, vuelve a resolver la ruta, revisa la lista protegida, mide de nuevo y calcula consecuencias; `destino` viene de `QuarantinePort.destino`; guarda el plan según P2. `AplicarPlan`: solo con un `plan_id` vigente; mueve elemento por elemento; un fallo no corta el resto; vuelve a revisar la lista protegida antes de cada movimiento. Errores como `ErrorAplicacion` | Con puertos falsos: `plan` no llama a `mover`; un id desconocido da el resultado de P5; un elemento protegido no entra al plan; `apply` con un `plan_id` inexistente da `plan_no_encontrado`; con 2 elementos y fallo en el segundo: `resultados` con `ok` y `error` (texto no vacío) y el primero movido; un segundo `apply` del mismo plan sigue P2 | T1, T2, T3 | Ejecutor Sonnet |
| T9 | `core/src/companion/application/cuarentena.py`, `core/tests/application/test_cuarentena.py` | `RestaurarElemento` y `ListarCuarentena`: delegan en `QuarantinePort` y arman `RestoreSalida` y `QuarantineSalida` | Con un puerto falso: `ruta_restaurada` es la que devuelve el puerto; `bytes_en_cuarentena` suma los elementos; lista vacía da `0` | T3 | Ejecutor Haiku |
| T10 | `core/src/companion/api/app.py`, `core/src/companion/api/__main__.py`, `core/tests/api/test_cuarentena_api.py` | Cuatro rutas nuevas que solo llaman a T7, T8 y T9. `crear_app` recibe los puertos nuevos como parámetros con nombre y valor por defecto, para no romper `test_snapshot.py`. Manejador de `ErrorAplicacion` a `ErrorBody` con el estado de P14. `apply` sin `confirmar: true` responde 400 `accion_no_confirmada` (especificación, sección 5), no el 422 de FastAPI. `__main__.py` conecta los adaptadores reales y la raíz de P1 | `TestClient` con escáner e inspector falsos y `FsQuarantine` en `tmp_path`: `snapshot` trae `recomendaciones` y `cuarentena`; ciclo `plan` → `apply` → `quarantine` → `restore` con el archivo de vuelta y el mismo contenido; `apply` con `{"plan_id": "x"}` o `"confirmar": false` da 400 `accion_no_confirmada`; `plan_id` desconocido da `plan_no_encontrado`; todas las respuestas validan contra `api_v1.py` y los errores contra `ErrorBody` | T6, T7, T8, T9 | Ejecutor Sonnet |
| T11 | Revisión de H3 | Contrato campo a campo; nada se borra; `realpath` en adaptador y comparación en dominio; ninguna prueba sale de `tmp_path`; fronteras de importación (`domain` sin dependencias, psutil solo en `adapters`) | Sin diferencias. Prueba manual en la máquina de la demo: solo `GET /snapshot` y `POST /plan`, sin `apply` | T10 | Validador Opus, esfuerzo medio |

Olas:

1. T0, T1, T2 y T3 en paralelo. Ninguna depende de otra.
2. T4, T5, T6, T7, T8 y T9 en paralelo. T4, T5, T6 y T9 dependen solo de T3. T7 y T8 dependen de T1, T2 y T3.
3. T10.
4. T11.

## 3. Bloqueos

| Decisión | Estado | Por qué |
|---|---|---|
| `restore` dentro de H3 | Decidido: entra en H3 | Lo pidió el usuario. En 0009, H4 queda como "restauración con un comando" (CLI y prueba en Linux) |
| `apply` sin `confirmar: true` | Decidido: 400 `accion_no_confirmada` | Especificación, sección 5. FastAPI daría 422; T10 lo traduce solo para `/api/v1/apply` |
| `programas` frente a `procesos_abiertos` | Decidido: misma lista | El contrato dice "solo procesos con el archivo abierto ahora" para ambos. 0008 (decisión 17) habla de hijos, pero gana el contrato |
| Puertos `ClockPort`, `IdGeneratorPort`, `ReportStorePort` | Fuera de H3 | H2 ya usa `datetime.now` y `uuid4` directamente. Se añaden cuando una prueba los necesite (P5 puede pedir `ReportStorePort`) |
| Vaciar la cuarentena | Fuera de H3 | No hay endpoint en el contrato. La persona la vacía a mano (decisión 8) |

### Decisiones de H3 (aprobadas)

| P | Decisión | Qué quedó fijado | Tareas |
|---|---|---|---|
| P1 | Raíz de cuarentena por SO | `~/.local/share/companion/cuarentena`, `%LOCALAPPDATA%\companion\cuarentena`, `~/Library/Application Support/companion/cuarentena` (opción A) | T10 (`__main__`) |
| P2 | Vigencia de planes | En memoria del proceso y de un solo uso: `apply` lo consume y un reinicio lo invalida (opción A) | T8 |
| P3 | Rutas protegidas y BD | Lista de especificación (`~/.ssh`, `~/.claude`, `~/.codex`, repos git, raíz de cuarentena, raíces del sistema), BD por extensión (`.db`, `.sqlite`, `.sqlite3`, `.mdb`) o carpetas de mysqld/postgres, más negar fuera de raíces escaneadas (opción B) | T1, T4 |
| P4 | Id estable de recomendación | `rec-` + 12 primeros hex de `sha256(tipo + ruta_resuelta)` (opción A) | T1 |
| P5 | Resolución de ids en `plan` | Usa recomendaciones del último snapshot en memoria y vuelve a medir/resolver esas rutas; id desconocido rechaza con 404 `plan_no_encontrado` y `detalle.ids_desconocidos` (opción B) | T7, T8 |
| P6 | Directorios escaneados | Solo lista blanca: pip, npm y miniaturas por SO, más `~/Downloads` o `~/Descargas` (opción A, ADR 0008 dec. 7) | T4 |
| P7 | Instaladores y profundidad | Extensiones `.exe`, `.msi`, `.dmg`, `.pkg`, `.deb`, `.rpm`, `.AppImage`, `.iso`; primer nivel de Descargas, solo archivos (opción A) | T1, T4 |
| P8 | Riesgo y textos | `cache`/`instalador` en `bajo`, `archivo_grande` en `medio`, sube a `alto` con procesos abiertos, mínimo `medio` si `consecuencias` es `null` (opción A) | T2 |
| P9 | `AccessDenied` en `open_files()` | Literal del contrato: `consecuencias: null` con razón `acceso_denegado` si cualquier proceso niega acceso (opción A) | T2, T5 |
| P10 | Restaurar si ruta original existe | Restaurar junto a la original con sufijo (`nombre (restaurado)` antes de extensión si aplica) y devolverla en `ruta_restaurada` (opción B) | T6, T9 |
| P11 | `id_cuarentena` desconocido | Nuevo código `elemento_no_encontrado` en `CodigoError` (PR de contrato aparte), HTTP 404 (opción B) | T6, T10 |
| P12 | Tope de tiempo del escaneo | Síncrono en `GET /snapshot` con tope de 5 s; si excede, lista parcial y `no_disponible["recomendaciones"] = "escaneo_incompleto"` (opción A) | T4, T7 |
| P13 | Mover entre volúmenes y espacio | Cae a copia verificada antes de borrar origen; valida espacio libre y devuelve `fuera_de_disco` (507) si no alcanza (opción A) | T6, T10 |
| P14 | Estados HTTP de error | 404 `plan_no_encontrado` y `elemento_no_encontrado`, 403 `ruta_protegida` y `acceso_denegado`, 507 `fuera_de_disco`, 501 `no_implementado`, 400 `accion_no_confirmada` (opción A) | T10 |
| P15 | Umbral 500 MB | `524_288_000` bytes (`500 * 1024 * 1024`, opción B) | T1 |

Nota de ejecución: al estar Claude en rate limit temporal, la orquestación y ejecución usan los modelos equivalentes de `docs/orquestacion/README.md` (sección 8: `gemini-4-hydrogen` con `thought_level` según rol y `codex` `gpt-6-luna`).

## 4. Fuera de H3

- `GET /api/v1/stream` (SSE) y `POST /api/v1/explain` (H5 y etapa siguiente).
- Restauración por CLI con un comando (H4).
- Vaciar la cuarentena desde la API.
- Matriz de SO, `open_files()` real en macOS y PyInstaller (H6).
- Cerrar procesos (la etapa 1 no lo hace; especificación, sección 6).

## 5. Riesgo principal

Pérdida de datos al mover. Un fallo a mitad de `apply` o de la copia entre volúmenes podría dejar un elemento fuera de su sitio y fuera del registro. Mitigación: T6 mueve primero y registra después con escritura atómica; si el registro falla, devuelve el elemento a su origen; entre volúmenes, verifica la copia antes de borrar el origen (P13). Las pruebas de T6 fuerzan esos fallos con `monkeypatch` sobre `tmp_path`, y T11 confirma que ningún camino borra datos de la persona.
