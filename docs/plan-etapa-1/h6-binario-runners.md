# Plan H6: binario que arranca en los tres runners

Base: `docs/adr/0009-plan-etapa-1.md` (fila H6, riesgo "PyInstaller en Windows y macOS", reparto: empaquetado es de la persona B), `docs/adr/0010-arquitectura-nucleo.md` (decisiones 4 y 5: uv, CI con sensores solo en la matriz), `docs/adr/0011-arquitectura-frontend.md` (decisión 10: el empaquetado en Windows y macOS no prueba el flujo completo), `docs/plan-etapa-1/h4-restauracion-cli.md` y `h5-stream-sse.md` (formato y cierre).

## 1. Objetivo y cierre

Empaquetar el núcleo (`core/src/companion/api/__main__.py`, el servidor en `127.0.0.1:8765`) con PyInstaller y probar el binario en una matriz de GitHub Actions: `ubuntu-latest`, `windows-latest` y `macos-latest`.

- El binario arranca sin Python instalado, sin `uv` y sin red, y sirve `GET /api/v1/snapshot` con 200 y un `report@1` válido.
- No cambia el código de producto: nada en `core/src/`, `contracts/` ni `core/src/companion/contract/`. H6 solo añade dependencia, script de prueba y job de CI.
- Probado en Linux al planificar (PyInstaller 6.22.3, Python 3.12.13 de uv): `--onedir` construye en 9 s, ocupa 44 MB, responde 200 al segundo intento de sondeo y termina limpio con `SIGINT`. También responde 200 dentro de `unshare -rn` (sin red, solo loopback). No hicieron falta `--hidden-import` ni `--collect-submodules`.

Cierre verificable:

```bash
# local, en core/ (Linux)
uv run ruff check && uv run ruff format --check && uv run pytest tests -q
uv run pyinstaller --noconfirm --clean --onedir --name companion --paths src src/companion/api/__main__.py
uv run python scripts/smoke_binario.py dist/companion/companion
# remoto: los tres jobs "binario" en verde y tres artefactos subidos
gh run watch --exit-status
```

## 2. Decisiones

Se toma la opción conservadora en cada punto: la que no toca código de producto, no añade herramientas fuera de uv y deja un único comando de build igual en local y en CI.

| D | Tema | Decisión | Por qué (alternativa descartada) |
|---|---|---|---|
| D1 | Formato | `--onedir`: carpeta `companion/` con el ejecutable `companion` (`companion.exe` en Windows) | Un solo proceso: en Windows `--onefile` lanza un proceso hijo y `terminate()` deja huérfano al servidor con el puerto ocupado. Sin extracción a temporal en cada arranque (más lento y peor con antivirus). Descartado `--onefile`: más cómodo de copiar, pero esos dos riesgos solo se ven en runners que no se prueban en local |
| D2 | Punto de entrada | `src/companion/api/__main__.py` tal cual, con `--paths src` | Su bloque `if __name__ == "__main__"` ya llama a `uvicorn.run(..., host="127.0.0.1", port=8765, timeout_graceful_shutdown=2)`; PyInstaller lo ejecuta como `__main__`. Probado en el spike. Descartado un script de entrada nuevo o un `.spec` versionado: un archivo más sin beneficio. El CLI de H4 (`companion restore`) no entra en el binario; la restauración está en `POST /api/v1/restore` |
| D3 | Respuesta esperada | 200 en los tres runners. Un 501 cuenta como fallo | `_SO` en `core/src/companion/api/app.py` cubre `Linux`, `Windows` y `Darwin`: los tres runners son SO soportados. Aceptar 501 escondería un fallo de detección de SO. 501 solo es válido en un SO fuera de `_SO`, que no está en la matriz |
| D4 | Qué prueba el runner | El mismo script en los tres: `core/scripts/smoke_binario.py` (biblioteca estándar más `ReportV1`). Arranca el binario con `HOME` y `USERPROFILE` en una carpeta temporal, `cwd` en esa carpeta y sin `PYTHONPATH`, `PYTHONHOME` ni `VIRTUAL_ENV`; sondea `GET /api/v1/snapshot` hasta 90 s; exige 200, que el cuerpo valide como `ReportV1` y que `so` sea el del runner (`linux`, `windows`, `macos`); luego detiene el proceso (`SIGINT` en POSIX, `terminate()` en Windows) y exige que termine en 10 s | Un script en Python evita tres variantes de shell (bash, PowerShell). El `HOME` temporal aísla `machine_id` y la cuarentena y deja el escaneo de disco vacío y rápido. Quitar las variables del venv prueba que el binario no depende de él. 90 s cubren el primer arranque en Windows con Defender. Descartado: `curl` en bash, porque no valida el esquema ni el `so` |
| D5 | Aprobado | Job `binario (<os>)` en verde en los tres: build, smoke con código 0 y artefacto subido. `fail-fast: false` para ver los tres resultados aunque falle uno | El criterio de 0009 es "arranca en los tres runners"; uno rojo deja H6 abierto |
| D6 | Sin red | Se prueba solo en Linux local con `unshare -rn` (T3). En CI no se corta la red | `unshare` sin privilegios está restringido por AppArmor en `ubuntu-latest`, y en Windows y macOS no hay equivalente simple. El binario no hace peticiones de red al arrancar (solo `uvicorn.run` en loopback); `--onedir` lleva todas las dependencias dentro |
| D7 | PyInstaller como dependencia | Grupo `dev` de `core/pyproject.toml`, con `uv add --dev "pyinstaller>=6.22.3,<7"`. La versión exacta la fija `core/uv.lock`, y CI usa `uv sync --locked` | Un solo `uv sync` en local y en CI; el lock de uv es universal y fija también `pefile` y `pywin32-ctypes` (Windows) y `macholib` (macOS). Descartado un grupo `empaquetado` aparte: un flag más en cada comando para ahorrar unos MB. Descartado `uv run --with pyinstaller`: versión sin fijar |
| D8 | Nombre del artefacto | Binario `companion`. Artefactos de Actions: `companion-linux-x64`, `companion-windows-x64`, `companion-macos-arm64` (`macos-latest` es Apple Silicon) | El SO y la arquitectura en el nombre evitan bajar el que no toca. Sin versión en el nombre: no hay releases |
| D9 | ¿Subir el binario? | Sí, con `actions/upload-artifact@v4`, `retention-days: 7`, `if-no-files-found: error`, solo si pasa el smoke. Sin releases ni firma | Permite a la persona B y al validador bajar y probar el binario de cada SO sin construirlo. 7 días bastan para revisar un PR. Firmar o notarizar es de etapa 2 |
| D10 | Coste de CI | `needs: contrato-dominio`: la matriz no arranca si fallan lint o contrato | No se gastan minutos de macOS y Windows en un PR que ya está rojo |

## 3. Tareas

Rama de implementación: `feat/h6-binario`, un solo PR. Cada tarea la revisa un validador **Opus con esfuerzo medio**, distinto del ejecutor, antes de pasar a la siguiente ola.

| id | Archivo(s) | Qué hace | Aceptación (comando, desde `core/` salvo que se indique) | Depende de | Rol | Ejecutor |
|---|---|---|---|---|---|---|
| T0 | `core/pyproject.toml`, `core/uv.lock` | Ejecutar en `core/`: `uv add --dev "pyinstaller>=6.22.3,<7"` (D7). Nada más; no editar a mano | `rg -n 'pyinstaller>=6.22.3,<7' pyproject.toml` encuentra la línea dentro de `dev`; `uv lock --check` pasa; `uv sync --locked && uv run pyinstaller --version` imprime `6.22.x` o mayor `6.x`; `rg -c '^name = "(pefile\|macholib)"$' uv.lock` da 2 (lock universal); `git diff --name-only` lista solo esos dos archivos | — | Ejecutor ligero | haiku |
| T1 | `core/scripts/smoke_binario.py` | Script `python scripts/smoke_binario.py <ruta_ejecutable>` con biblioteca estándar (`subprocess`, `urllib.request`, `tempfile`, `signal`, `platform`) y `companion.contract.report_v1.ReportV1`, según D4. Salida 0 si pasa; 1 con mensaje en `stderr` y el log del binario si: no existe la ruta, el proceso termina antes de responder, no hay 200 en 90 s, el cuerpo no valida, `so` no coincide o no termina en 10 s tras la señal (entonces `kill`). Sin `argparse` (un solo argumento posicional) | Construir con `uv run --with "pyinstaller==6.22.3" pyinstaller --noconfirm --clean --onedir --name companion --paths src src/companion/api/__main__.py` (no depende de T0). Después: `uv run python scripts/smoke_binario.py dist/companion/companion` sale con 0 e imprime el `so` y el tiempo hasta el 200; `uv run python scripts/smoke_binario.py /bin/false` sale con 1 en menos de 5 s; `uv run python scripts/smoke_binario.py no/existe` sale con 1; `pgrep -f dist/companion/companion` vacío después de cada caso; `uv run ruff check scripts && uv run ruff format --check scripts` pasan | — | Ejecutor medio | codex (`gpt-6-luna`, esfuerzo medio) |
| T2 | `.github/workflows/ci.yml`, `core/.gitignore` | Añadir el job `binario` con el YAML exacto de la sección 4, sin tocar el job `contrato-dominio`. Añadir a `core/.gitignore` tres líneas: `build/`, `dist/`, `companion.spec` | Desde la raíz: `uv run --no-project --with pyyaml python -c "import yaml; j=yaml.safe_load(open('.github/workflows/ci.yml'))['jobs']; assert [m['os'] for m in j['binario']['strategy']['matrix']['include']]==['ubuntu-latest','windows-latest','macos-latest']; assert j['binario']['needs']=='contrato-dominio'; assert j['binario']['strategy']['fail-fast'] is False; print('ok')"` imprime `ok`; `git diff origin/main -- .github/workflows/ci.yml` solo añade líneas; `rg -n '^(build/\|dist/\|companion.spec)$' core/.gitignore` encuentra las tres | — | Ejecutor docs | opencode-free (`opencode/deepseek-v4.1-flash-free`) |
| T3 | Revisión local de H6 (Linux) | Ruff y pytest en `core/`. Build con el lock de T0 (comando de la sección 1) y smoke de T1. Prueba sin red. Comprobar que no cambia código de producto ni contrato | Ruff y pytest en verde. `uv run python scripts/smoke_binario.py dist/companion/companion` sale con 0. Sin red: `H=$(mktemp -d); unshare -rn sh -c "ip link set lo up; HOME=$H ./dist/companion/companion & sleep 3; curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8765/api/v1/snapshot; kill -INT \$!"` imprime `200`. `ss -ltn \| rg 8765` mientras corre muestra solo `127.0.0.1:8765`. `git diff --name-only origin/main` lista solo `.github/workflows/ci.yml`, `core/.gitignore`, `core/pyproject.toml`, `core/uv.lock` y `core/scripts/smoke_binario.py`. `git status --short` no muestra `build/`, `dist/` ni `companion.spec` | T0, T1, T2 | Validador | Opus, esfuerzo medio |
| T4 | Verificación en runners | `git push -u origin feat/h6-binario` y esperar el workflow | `gh run watch --exit-status` sale con 0. `gh run view --json jobs --jq '.jobs[] \| "\(.name) \(.conclusion)"'` muestra `success` en `contrato-dominio` y en los tres `binario`. El log de cada `binario` tiene la línea del smoke con su `so` (`linux`, `windows`, `macos`). `gh api repos/AronJustoC/Deskathon/actions/runs/<id>/artifacts --jq '.artifacts[].name'` lista los tres nombres de D8. Opcional: bajar `companion-linux-x64` con `gh run download` y pasarle el smoke | T3 | Validador | Opus, esfuerzo medio |
| T5 | Condicional: solo si T4 falla en Windows o macOS | Corregir lo mínimo según el log, en `ci.yml` o en los flags de build (mismos flags en local y CI). Remedios conocidos, por orden: (a) error de importación de uvicorn: añadir `--collect-submodules uvicorn`; (b) fallo de PyInstaller con el Python de uv: añadir `actions/setup-python@v5` con `python-version: "3.12"` y `UV_PYTHON_PREFERENCE: only-system` en el job; (c) timeout en Windows: subir el sondeo de T1 a 180 s. No tocar `core/src/` | Los mismos de T4 en un nuevo run, y T3 sigue en verde en local | T4 | Ejecutor medio | sonnet |

Olas:

1. T0, T1 y T2 en paralelo. Ninguna depende de otra (T1 construye con `uv run --with` para no esperar a T0).
2. T3, en fila.
3. T4, en fila. T5 solo si T4 falla; después se repite T4.

| Ejecutor | Tareas |
|---|---|
| haiku | T0 |
| codex | T1 |
| opencode-free | T2 |
| sonnet | T5 (condicional) |
| Opus medio (validador) | revisión de cada tarea, T3 y T4 |

## 4. Job `binario` (YAML exacto para T2)

Se añade al final de `jobs:` en `.github/workflows/ci.yml`:

```yaml
  binario:
    name: binario (${{ matrix.os }})
    needs: contrato-dominio
    strategy:
      fail-fast: false
      matrix:
        include:
          - os: ubuntu-latest
            artefacto: companion-linux-x64
            ejecutable: dist/companion/companion
          - os: windows-latest
            artefacto: companion-windows-x64
            ejecutable: dist/companion/companion.exe
          - os: macos-latest
            artefacto: companion-macos-arm64
            ejecutable: dist/companion/companion
    runs-on: ${{ matrix.os }}
    defaults:
      run:
        working-directory: core
        shell: bash
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - run: uv sync --locked
      - run: uv run pyinstaller --noconfirm --clean --onedir --name companion --paths src src/companion/api/__main__.py
      - run: uv run python scripts/smoke_binario.py ${{ matrix.ejecutable }}
      - uses: actions/upload-artifact@v4
        with:
          name: ${{ matrix.artefacto }}
          path: core/dist/companion/
          if-no-files-found: error
          retention-days: 7
```

`shell: bash` también en Windows (Git Bash del runner), para que el mismo comando sirva en los tres. `permissions: contents: read` del workflow basta para subir artefactos.

## 5. Bloqueos y decisiones por defecto

Sin bloqueos abiertos. Se tomaron por defecto:

| Pregunta | Tomada | Por qué |
|---|---|---|
| ¿Archivo único o carpeta? | Carpeta (`--onedir`) | D1 |
| ¿200 o 501 en algún runner? | 200 en los tres; 501 es fallo | D3 |
| ¿PyInstaller en `dev` o grupo aparte? | `dev`, fijado por `uv.lock` | D7 |
| ¿Subir el binario? | Sí, artefacto de Actions 7 días; sin releases | D9 |
| ¿Se prueba "sin red" en CI? | No; solo en Linux local con `unshare -rn` | D6 |
| ¿El binario incluye la UI? | No | `ui/` no está en `main`. Cuando llegue, se añade `--add-data` con el build de Vite en el mismo comando de build |
| ¿El binario incluye el CLI de restauración? | No | D2 |
| ¿Puerto configurable? | No, 8765 fijo como hoy | Los runners están limpios; cambiarlo tocaría `core/src/` |

## 6. Fuera de H6

- Releases, firma de código y notarización de macOS. Un binario bajado en macOS trae el atributo de cuarentena de Gatekeeper; quitarlo (`xattr -d com.apple.quarantine`) queda para etapa 2.
- macOS Intel (`macos-13`) y Windows o Linux ARM.
- UI dentro del binario y emparejamiento por token (0011, decisión 5).
- Flujo completo `snapshot` → `plan` → `apply` → `restore` en el binario: es H7, solo en Linux (0011, decisión 10).

## 7. Riesgo principal

Que el binario falle solo en Windows o macOS, que no se pueden probar en local. Mitigación:

- `fail-fast: false` muestra los tres resultados en un mismo run.
- El smoke imprime el log del binario al fallar, así T5 corrige con el error a la vista.
- T5 trae los remedios conocidos en orden. El más probable es (b), el Python de uv con PyInstaller fuera de Linux; el plan B es `setup-python`.
