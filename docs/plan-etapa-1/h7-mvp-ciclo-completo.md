# Plan H7: ciclo completo en Linux (criterio de MVP)

Base: `docs/adr/0009-plan-etapa-1.md` (fila H7; reparto A núcleo / B UI; el contrato es el único acople), `docs/adr/0008-decisiones-grilling-mvp.md` (decisiones 1, 8, 13, 16, 17, 19), `docs/adr/0006-stack-frontend-escalable.md`, `docs/adr/0007-arquitectura-tipo-t3.md`, `docs/adr/0010-arquitectura-nucleo.md`, `docs/adr/0011-arquitectura-frontend.md`, `docs/arquitectura/especificacion-backend.md`, `docs/arquitectura/especificacion-frontend.md`, `docs/arquitectura/contrato-report-v1.md` (incluida la sección `GET /api/v1/stream` de H5) y los planes H4 a H6 como formato.

## 1. Objetivo y cierre

Estado en `main`: el núcleo sirve `snapshot`, `stream` (SSE), `plan`, `apply`, `restore` y `quarantine`; hay CLI `companion` (quarantine, restore) y binario PyInstaller probado en tres runners. Falta:

- **Núcleo:** servir `ui/dist` desde el mismo proceso (0006, 0007 punto 5) y validar `Host` y `Origin` (especificación backend, sección 6).
- **UI (persona B):** todo `ui/`: dashboard en vivo por SSE, botón Analizar, recomendaciones con "Ver detalle", aviso flotante de consecuencias, diálogo de aprobación con la lista exacta del plan, historial (zona Cuarentena) con restaurar.
- **CI:** job `ui-ubuntu` con lint, tipos, Vitest, Playwright contra el núcleo real y binario de Linux con la UI dentro.

**Criterio de MVP (decisión 13 de 0008), verificable:** en Linux, con el núcleo real en `127.0.0.1:8765` sirviendo la UI construida, Playwright hace: dashboard recibe al menos 2 eventos SSE → Analizar → aparece la recomendación del instalador de prueba (600 MB) → Ver detalle y aviso de consecuencias → Mover a cuarentena → diálogo con la lista exacta y foco en Cancelar → Confirmar → resultado `ok` y el archivo ya no está en Descargas → zona Cuarentena lo lista → Restaurar → el archivo vuelve a su ruta.

```bash
# local (Linux), desde la raíz
(cd core && uv sync --locked && uv run ruff check && uv run ruff format --check && uv run pytest tests -q)
(cd ui && bun install --frozen-lockfile && bun run lint && bun run contrato:check && bun run typecheck && bun run test && bun run e2e)
# remoto: job ui-ubuntu y los tres binario en verde
gh run watch --exit-status
```

## 2. Alcance

Dentro:
- Núcleo: montaje estático de `ui/dist`, validación de `Host` y `Origin`.
- Contrato: solo documentación de acceso (T0). Sin cambios en `core/src/companion/contract/` ni en `contracts/*.schema.json`.
- UI: estructura de la especificación frontend, sección 1; zonas Dashboard, Recomendaciones, Cuarentena; flujo de aprobación de la sección 6; mapa de errores de la sección 7.
- CI Ubuntu y binario de Linux con UI.

Fuera:
- UI en Windows y macOS (el binario sin UI ya pasa en los runners; 0011, decisión 10).
- Emparejamiento por token y cookie de sesión (D1). `POST /api/v1/explain`.
- Historial de lecturas (0011: etapa 2). Integración con Deska. VRAM.
- README de instalación (decisión 12 de 0008), video y releases.

## 3. Decisiones (opción conservadora)

| D | Tema | Decisión | Por qué (alternativa descartada) |
|---|---|---|---|
| D1 | Autenticación | MVP sin token ni cookie. El núcleo exige `Host` en {`127.0.0.1`, `localhost`} (cualquier puerto) y, en métodos distintos de GET y HEAD, que `Origin` (si viene) tenga uno de esos hosts. Si no: 403 `acceso_denegado` con `ErrorBody` | Con bind en `127.0.0.1`, el ataque real es desde una web: DNS rebinding (lo para `Host`) y CSRF (lo para `Origin`). Un proceso local ya tiene los permisos del usuario. El canje de token toca contrato, CLI, smoke de H6, UI y Playwright a un día del cierre. Descartado: implementar ahora `POST /api/v1/sesion`. Queda para un PR de contrato posterior |
| D2 | Servir la UI | `crear_app(..., dir_ui: Path \| None = None)` monta `StaticFiles(directory=dir_ui, html=True)` en `/` después de las rutas `/api`, solo si existe `index.html`. `__main__` resuelve `Path(sys._MEIPASS)/"ui"` si está congelado y `<repo>/ui/dist` si no | Starlette ya trae `StaticFiles`; sin dependencias nuevas. Sin `dir_ui`, las pruebas actuales no cambian |
| D3 | Tipos y validación | Generador `ui/scripts/generar-contrato.ts`: desreferencia `contracts/*.schema.json` (`@apidevtools/json-schema-ref-parser`) y emite zod con `json-schema-to-zod` en `ui/src/contrato/`. Los tipos salen de `z.infer`, sin un segundo generador. `bun run contrato:check` regenera y exige `git diff --exit-code` | Una herramienta: zod y tipos no pueden divergir. Respaldo si T4 no pasa sus pruebas en el primer intento: Ajv (validadores) más `json-schema-to-typescript` (tipos), y se registra en 0011 (T16). Descartado: escribir el zod a mano |
| D4 | Stream y snapshot | La UI toma del stream solo `cpu`, `ram`, `disco` y `procesos`; `recomendaciones` y `cuarentena` salen del último `GET /snapshot` (contrato, sección stream). Al cargar y al volver a la pestaña: primero snapshot, luego `EventSource` | Lo fija el contrato de H5 |
| D5 | Historial | La zona Cuarentena es el historial: lista `GET /api/v1/quarantine` con `movido_en`, tamaño y ruta original, más Restaurar | 0011 deja el historial de lecturas en etapa 2; lo que la persona necesita ver es qué se movió y cuándo |
| D6 | Antes y después (decisión 1 de 0008) | Tras `apply`, la UI vuelve a pedir snapshot y quarantine y muestra "En cuarentena: X GB → Y GB" | La cuarentena está en el mismo disco: lo movido no es espacio libre (decisión 8) |
| D7 | Gráfica | Sparkline SVG propio con las últimas 60 lecturas de CPU y RAM, sin librería | 0006 deja uPlot o Recharts abierto; ninguno hace falta para una línea. Se añade si se piden ejes o zoom |
| D8 | Bytes | Base binaria con etiqueta "GB" y "MB", igual que `core/src/companion/domain/textos.py` (`1024**3`) | Los textos del núcleo y de la UI dan el mismo número |
| D9 | Lockfile | `ui/bun.lock` (bun 1.2 o mayor lo escribe en texto). T16 corrige `bun.lockb` en la especificación | Diff legible en PR |
| D10 | Binario con UI | Solo Linux, en el job nuevo `ui-ubuntu`: `--add-data ../ui/dist:ui`. La matriz `binario` de H6 no cambia | Sin bun en los runners de Windows y macOS (riesgo de 0011, decisión 11); H6 sigue verde |
| D11 | e2e | Playwright con `webServer` que arranca `core/.venv/bin/python -m companion.api` con `HOME` temporal y un `Downloads/instalador-demo.deb` disperso de 600 MB (`truncate`) | `st_size` cuenta el tamaño aparente: supera el umbral de 500 MB sin ocupar disco. El python del venv evita que `uv` busque su caché en el `HOME` temporal |
| D12 | Abrir navegador | No se abre solo. uvicorn ya imprime `http://127.0.0.1:8765` | Sin cambios en el CLI; abrir el navegador en CI o en el smoke sería ruido |

## 4. Mapa de tandas

| Tanda | Tareas (paralelas dentro de la tanda) | Entra cuando |
|---|---|---|
| 1 | T0, T1, T3, T7 | — |
| 2 | T2 (←T0), T4 (←T3), T12 (←T3) | merge de su dependencia |
| 3 | T5 (←T4, T7), T6 (←T4), T16 (←T2, T4) | |
| 4 | T8, T9, T10, T11 | T4, T5, T7, T12 |
| 5 | T13 | T1, T6, T8 a T11 |
| 6 | T15 (←T2, T13), T14 (←T3, T4) | T14 se mergea después de T15 |
| 7 | T17 cierre local | todo lo anterior |
| 8 | T18 CI remoto | T17 |

Flujo: rama corta por tarea, PR a `main` (decisión 18 de 0008). El PR de T0 se mergea antes que el de T2 (0009: contrato primero). Ninguna tarea de UI toca `core/` ni `contracts/`.

## 5. Tareas

Validador: **Opus, esfuerzo medio**, siempre distinto del ejecutor, antes de cada merge. En las tandas 4, 5 y 6 revisa además **Codex** (`gpt-6-luna`) las tareas que no hizo Codex; las que hizo Codex (T10, T15) las revisa además sonnet. Comandos desde la raíz salvo que se indique.

| ID | Archivo(s) | Qué hace | Criterio (comando) | Depende de | Ejecutor | Validador |
|---|---|---|---|---|---|---|
| T0 | `docs/arquitectura/contrato-report-v1.md` | PR de contrato (rama `docs/contrato-acceso-h7`). Reemplaza "Todos bajo `127.0.0.1`, con cookie de sesión (ADR 0007)." por una subsección `### Acceso (MVP)`: bind `127.0.0.1:8765`; `Host` debe ser `127.0.0.1` o `localhost` (cualquier puerto), si no 403 `acceso_denegado`; en métodos distintos de GET y HEAD, un `Origin` presente cuyo host no sea uno de esos da 403 `acceso_denegado` (sin `Origin` se acepta); `GET /` sirve la UI cuando existe `ui/dist`; token y cookie de sesión pospuestos, llegarán por PR de contrato con `POST /api/v1/sesion`. Necesita el visto bueno de la persona B | `rg -n "con cookie de sesión \(ADR 0007\)" docs/arquitectura/contrato-report-v1.md` vacío; `rg -n "### Acceso\|acceso_denegado\|Origin" docs/arquitectura/contrato-report-v1.md` encuentra las tres; `git diff --name-only origin/main` lista solo ese archivo; `python3 docs/adr/adr.py --check` pasa | — | opencode `mimo-v2.6-flash-free` | Opus medio |
| T1 | `core/src/companion/api/app.py`, `core/src/companion/api/__main__.py`, `core/tests/api/test_ui_estatica.py` | D2. Parámetro `dir_ui: Path \| None = None` al final de `crear_app`; si `dir_ui/"index.html"` existe, `app.mount("/", StaticFiles(directory=dir_ui, html=True), name="ui")` al final. En `__main__`, `_dir_ui()` y `crear_app(..., dir_ui=_dir_ui())`. No toca rutas `/api` | En `core/`: `uv run ruff check && uv run ruff format --check && uv run pytest tests -q` en verde. Con `tmp_path/index.html` que contiene `<div id="root">`: `GET /` da 200 con ese texto; `GET /api/v1/snapshot` sigue dando JSON `report@1`; sin `dir_ui`, `GET /` da 404. `git diff --stat origin/main -- core/src/companion/contract contracts` vacío | — | codex `gpt-6-luna` | Opus medio |
| T2 | `core/src/companion/api/app.py`, `core/src/companion/api/__main__.py`, `core/tests/api/test_acceso.py` | D1. Parámetro `hosts_permitidos: frozenset[str] \| None = None` en `crear_app`; si no es `None`, un único `@app.middleware("http")` compara el hostname de `Host` (sin puerto) y, en métodos distintos de GET y HEAD, el hostname de `Origin` si viene. Si no está permitido: `JSONResponse` 403 con `ErrorBody(codigo=acceso_denegado)`. `__main__` pasa `frozenset({"127.0.0.1", "localhost"})` | En `core/`: ruff y `uv run pytest tests -q` en verde. Con `TestClient(app, base_url="http://127.0.0.1:8765")`: snapshot 200; `headers={"host": "evil.com"}` da 403 `acceso_denegado` y valida como `ErrorBody`; `host: localhost:5173` da 200; `POST /api/v1/restore` con `Origin: http://evil.com` da 403; con `Origin: http://localhost:5173` da 404 `elemento_no_encontrado`; sin `Origin` da 404. Los tests existentes (host `testserver`, sin `hosts_permitidos`) pasan sin cambios | T0 | sonnet | Opus medio |
| T3 | `ui/package.json`, `ui/bun.lock`, `ui/vite.config.ts`, `ui/tsconfig*.json`, `ui/index.html`, `ui/biome.json`, `ui/components.json`, `ui/.gitignore`, `ui/src/main.tsx`, `ui/src/App.tsx`, `ui/src/index.css`, `ui/src/lib/utils.ts`, `ui/src/componentes/ui/{button,card,dialog,popover}.tsx`, `ui/tests/setup.ts`, `ui/tests/humo.test.tsx` | Andamiaje de la especificación frontend, sección 1: React, Vite y TypeScript estricto con bun; Tailwind v4 (`@tailwindcss/vite`) con tokens claro y oscuro en `index.css`; shadcn/ui con button, card, dialog y popover; Biome; Vitest con jsdom y Testing Library. Proxy de desarrollo `/api` → `http://127.0.0.1:8765`. Scripts: `dev`, `build` (`tsc -b && vite build`), `typecheck`, `test` (`vitest run`), `lint` (`biome ci .`). `.gitignore`: `node_modules/`, `dist/`, `e2e/.home-e2e`, `test-results/`, `playwright-report/`. `App.tsx` es un placeholder. No crea `src/textos/es.ts` (T7) ni `src/formato.ts` (T12) | En `ui/`: `bun install --frozen-lockfile && bun run lint && bun run typecheck && bun run test && bun run build` en verde; `rg -n 'id="root"' dist/index.html` encuentra la línea; `rg -n "127.0.0.1:8765" vite.config.ts` la encuentra; `git diff --name-only origin/main` solo lista rutas bajo `ui/` | — | codex `gpt-6-luna` | Opus medio |
| T4 | `ui/scripts/generar-contrato.ts`, `ui/src/contrato/report_v1.ts`, `ui/src/contrato/api_v1.ts`, `ui/tests/contrato.test.ts`, `ui/tests/fixtures/report.json`, `ui/package.json`, `ui/bun.lock` | D3. Por cada `$defs` y por el raíz exporta `const X = z...` y `type X = z.infer<typeof X>` (`ReportV1`, `PlanEntrada`, `PlanSalida`, `ApplyEntrada`, `ApplySalida`, `RestoreEntrada`, `RestoreSalida`, `QuarantineSalida`, `ErrorBody`, `CodigoError`). Archivos con cabecera "generado, no editar". Scripts `contrato` y `contrato:check`. Fixture: el ejemplo de `report@1` del contrato | En `ui/`: `bun run contrato:check && bun run typecheck && bun run test` en verde. Tests: el fixture valida; con `schema: "report@2"` falla; con `ram: null` y `no_disponible.ram` valida; `ErrorBody` con `elemento_no_encontrado` valida y con `otro` falla; `PlanSalida` del ejemplo del contrato valida. Respaldo de D3 si falla en el primer intento | T3 | sonnet | Opus medio |
| T7 | `ui/src/textos/es.ts` | Todas las cadenas, `as const`, por grupos: `errores` (`plan_no_encontrado`, `elemento_no_encontrado`, `ruta_protegida`, `accion_no_confirmada`, `acceso_denegado`, `fuera_de_disco`, `no_implementado`, `desconocido`, `red`, `sesion`, `version_no_soportada`), `dashboard` (título, cpu, ram, disco, procesos, analizar, analizando, ultima_lectura, no_disponible), `recomendaciones` (título, vacio, ver_detalle, ocultar_detalle, ruta, tamano, tipo y sus 3 valores, riesgo y sus 3 valores, consecuencias, sin_consecuencias, consecuencias_desconocidas, mover_a_cuarentena), `aprobacion` (titulo, cancelar, confirmar, aplicando, destino, ok, error, antes_despues), `cuarentena` (titulo, vacia, restaurar, restaurado, movido_en, ruta_original), `sesion` (`caducada`: "Vuelve a abrir el panel desde la terminal"), `comun` (reintentar). Español neutro, frases cortas | `bunx tsc --noEmit --strict --target es2022 ui/src/textos/es.ts` sin errores; `rg -c "elemento_no_encontrado\|version_no_soportada\|Vuelve a abrir el panel desde la terminal" ui/src/textos/es.ts` da al menos 3; `git diff --name-only origin/main` lista solo ese archivo | — | opencode `flint-v1.1-free` | Opus medio |
| T12 | `ui/src/formato.ts`, `ui/tests/formato.test.ts` | D8. `formatoBytes(n: number \| null)`: `null` → "—"; menor de 1 GB → "N MB"; mayor o igual → "X GB" (entero si es exacto, si no 1 decimal), con `1024**3`; `formatoPorcentaje(n)`; `formatoFecha(iso)` con `Intl.DateTimeFormat("es")` | En `ui/`: `bun run test -- formato` en verde con: `formatoBytes(2147483648) === "2 GB"`, `formatoBytes(629145600) === "600 MB"`, `formatoBytes(null) === "—"`, `formatoBytes(1610612736) === "1.5 GB"`; `bun run lint && bun run typecheck` | T3 | opencode `nemotron-3.5-lightning-free` | Opus medio |
| T5 | `ui/src/api/cliente.ts`, `ui/tests/cliente.test.ts` | Especificación frontend, secciones 3 y 7. `obtenerSnapshot`, `obtenerCuarentena`, `crearPlan(ids)`, `aplicarPlan(planId)` (manda `confirmar: true`; solo lo llama el diálogo), `restaurar(id)`. `fetch` con `credentials: "same-origin"`; valida cada respuesta con zod de T4. Errores tipados: `ErrorApi{codigo, status}` (cuerpo `ErrorBody`), 401 → `codigo: "sesion"`, fallo de red → `ErrorRed`, cuerpo inválido o `schema` distinto de `report@1` → `ErrorContrato` (`version_no_soportada`). `mensajeDeError(e)` devuelve el texto de `textos.errores`, nunca el `mensaje` del servidor | En `ui/`: `bun run test -- cliente` en verde con `fetch` simulado: respuesta válida devuelve el objeto; 404 `plan_no_encontrado` da `ErrorApi` y su texto de `es.ts`; 401 da `sesion` sin reintento (un solo `fetch`); `TypeError` da `ErrorRed`; `schema: "report@2"` da `version_no_soportada`; 422 de FastAPI (sin `ErrorBody`) da `desconocido`. `aplicarPlan` envía `{"plan_id":…,"confirmar":true}`. `bun run lint && bun run typecheck` | T4, T7 | codex `gpt-6-luna` | Opus medio |
| T6 | `ui/src/api/useStream.ts`, `ui/tests/useStream.test.tsx` | D4. `useStream({alVolver})` devuelve `{vivo: ReportV1 \| null, conectado: boolean}`. Con `document.visibilityState === "visible"`: `await alVolver()`, luego `new EventSource("/api/v1/stream")`, escucha el evento `snapshot`, valida con zod y descarta lo inválido. Con `hidden`: `close()`. Al desmontar: `close()` y quita el listener | En `ui/`: `bun run test -- useStream` en verde con `EventSource` falso: abre solo si está visible; al ocultar llama a `close()`; al volver llama a `alVolver` antes de abrir (orden comprobado); un evento válido actualiza `vivo`; uno inválido no lo cambia; al desmontar cierra. `bun run lint && bun run typecheck` | T4 | sonnet | Opus medio |
| T16 | `docs/adr/0011-arquitectura-frontend.md`, `docs/arquitectura/especificacion-frontend.md` | Registrar lo decidido: herramienta de zod elegida en T4 (0011, decisión 2 y "Queda por verificar"); spec sección 1 `bun.lock`; sección 4 "pospuesto en el MVP, ver contrato, sección Acceso"; sección 5 "Cuarentena = historial (D5)"; sección 11 job `ui-ubuntu`. Sin cambiar otras decisiones | `python3 docs/adr/adr.py --check` pasa; `rg -n "bun.lockb" docs/arquitectura/especificacion-frontend.md` vacío; `rg -n "json-schema-to-zod\|Ajv" docs/adr/0011-arquitectura-frontend.md` encuentra la herramienta usada; `git diff --name-only origin/main` lista solo esos dos archivos | T2, T4 | opencode `muse-ember-1.1-free` | Opus medio |
| T8 | `ui/src/zonas/Dashboard.tsx`, `ui/src/componentes/Sparkline.tsx`, `ui/tests/Dashboard.test.tsx` | Zona Dashboard: tarjetas de CPU %, RAM (usada/total), disco (libre/total, punto de montaje), procesos total y top 5 (nombre, CPU, memoria). Campo `null` → "No disponible" con la razón de `no_disponible`. Sparkline SVG (D7) con las últimas 60 lecturas. Botón "Analizar" (prop `onAnalizar`, estado `analizando` deshabilita). Hora de la última lectura con `data-testid="lectura-hora"` | En `ui/`: `bun run test -- Dashboard` en verde: con el fixture muestra "23.5" y "firefox"; con `ram: null` muestra el texto de no disponible; clic en Analizar llama a `onAnalizar` una vez; con `analizando` el botón está deshabilitado; el sparkline dibuja un `polyline` con N puntos para N lecturas. `bun run lint && bun run typecheck` | T4, T7, T12 | opencode `hy4-flash-free` | Opus medio + Codex |
| T9 | `ui/src/zonas/Recomendaciones.tsx`, `ui/tests/Recomendaciones.test.tsx` | Zona Recomendaciones (decisiones 16, 17 y 19 de 0008): por elemento, casilla, riesgo (insignia) y `beneficio_texto` y `riesgo_texto`; "Ver detalle" despliega ruta, tamaño y tipo; aviso flotante (popover de shadcn) con `consecuencias.procesos_abiertos` (`pid`, `nombre`), "sin procesos" si `[]` y "no se pudo comprobar" (con la razón) si es `null`. Botón "Mover a cuarentena" activo con al menos una casilla; llama a `onMover(ids)`. Lista vacía → texto `vacio` | En `ui/`: `bun run test -- Recomendaciones` en verde: el fixture muestra la frase de beneficio; Ver detalle muestra la ruta y la oculta al segundo clic; el aviso lista "pip (5310)"; con `consecuencias: null` muestra el texto de desconocidas; sin selección el botón está deshabilitado; con una casilla llama a `onMover(["rec-001"])`. `bun run lint && bun run typecheck` | T4, T7, T12 | sonnet | Opus medio + Codex |
| T10 | `ui/src/zonas/DialogoAprobacion.tsx`, `ui/tests/DialogoAprobacion.test.tsx` | Especificación frontend, sección 6. Props `{ids, abierto, onCerrar, onAplicado(salida: ApplySalida)}`. Al abrir llama a `crearPlan(ids)`; muestra `elementos` exactos: ruta, tamaño, acción, destino, riesgo y consecuencias. Foco inicial en Cancelar. Solo "Confirmar" llama a `aplicarPlan(plan_id)`. Muestra `resultados` por elemento (`ok` o `error` con su texto); un error no oculta los demás. Errores de `crearPlan` o `aplicarPlan` con `mensajeDeError` | En `ui/`: `bun run test -- DialogoAprobacion` en verde con el cliente simulado: al abrir, Cancelar tiene el foco; se ve la ruta y el destino del plan; Cancelar no llama a `aplicarPlan`; Confirmar lo llama una vez con el `plan_id`; con un `ok` y un `error` se ven los dos; un 404 `plan_no_encontrado` muestra su texto. `rg -n "aplicarPlan" src --glob '!src/api/**'` solo aparece en este archivo. `bun run lint && bun run typecheck` | T5, T7, T12 | codex `gpt-6-luna` | Opus medio + sonnet |
| T11 | `ui/src/zonas/Cuarentena.tsx`, `ui/tests/Cuarentena.test.tsx` | Zona Cuarentena e historial (D5). Props `{datos: QuarantineSalida \| null, onRestaurado()}`. Lista ruta original, tamaño, `movido_en` y total `bytes_en_cuarentena`; botón Restaurar por elemento llama a `restaurar(id)`, muestra `ruta_restaurada` y llama a `onRestaurado`. Vacía → texto `vacia`. Error → `mensajeDeError` | En `ui/`: `bun run test -- Cuarentena` en verde con el cliente simulado: lista la ruta del ejemplo del contrato y "2 GB"; Restaurar llama a `restaurar("q-001")` y después a `onRestaurado`; 404 `elemento_no_encontrado` muestra su texto; vacía muestra `vacia`. `bun run lint && bun run typecheck` | T5, T7, T12 | opencode `iceman-free` | Opus medio + Codex |
| T13 | `ui/src/App.tsx`, `ui/tests/App.test.tsx` | Ensamblado sin router (0011, decisión 6). Estado: `informe` (último snapshot), `vivo` (`useStream` con `alVolver` = recargar snapshot y quarantine), `cuarentena`. Dashboard con `vivo ?? informe` para cpu, ram, disco y procesos; Recomendaciones y bytes en cuarentena de `informe` (D4). Analizar recarga el snapshot. Al aplicar o restaurar: recarga snapshot y quarantine y muestra "En cuarentena: X GB → Y GB" (D6). `ErrorApi` `sesion` → pantalla de sesión caducada; `ErrorRed` → aviso con "Reintentar" manual | En `ui/`: `bun run test -- App` en verde con cliente y stream simulados: al montar, snapshot antes del stream; un evento del stream cambia la CPU sin borrar recomendaciones; tras `onAplicado` se ve el texto de antes y después; con `sesion` solo se ve la pantalla de sesión; con `ErrorRed` aparece Reintentar y al pulsarlo se repite el snapshot. `bun run lint && bun run typecheck && bun run build` | T1, T6, T8, T9, T10, T11 | sonnet | Opus medio + Codex |
| T15 | `ui/playwright.config.ts`, `ui/e2e/arrancar-nucleo.sh`, `ui/e2e/ciclo.spec.ts`, `ui/package.json`, `ui/bun.lock` | D11. Script `e2e`: `bun run build && playwright test`. `arrancar-nucleo.sh`: `T=$(mktemp -d)`, crea `$T/Downloads/instalador-demo.deb` con `truncate -s 600M`, escribe `$T` en `e2e/.home-e2e` y hace `exec env HOME="$T" ../core/.venv/bin/python -m companion.api`. Config: solo chromium, `baseURL` `http://127.0.0.1:8765`, `webServer.url` el snapshot, `timeout` 60 s. Spec: el flujo completo del criterio de MVP (sección 1), con `fs.existsSync` sobre la ruta del instalador antes de aplicar, después de aplicar y después de restaurar. Selectores por rol y texto de `es.ts` | En `ui/`, con `(cd ../core && uv sync --locked)` hecho: `bunx playwright install chromium && bun run e2e` en verde; la prueba comprueba al menos 2 valores distintos de `lectura-hora` y el foco en Cancelar. `pgrep -f "companion.api"` vacío al terminar | T2, T13 | codex `gpt-6-luna` | Opus medio + sonnet |
| T14 | `.github/workflows/ci.yml` | Añadir el job `ui-ubuntu` con el YAML exacto de la sección 6, sin tocar `contrato-dominio` ni `binario` | `uv run --no-project --with pyyaml python -c "import yaml; j=yaml.safe_load(open('.github/workflows/ci.yml'))['jobs']; assert 'ui-ubuntu' in j and j['ui-ubuntu']['needs']=='contrato-dominio'; assert [m['os'] for m in j['binario']['strategy']['matrix']['include']]==['ubuntu-latest','windows-latest','macos-latest']; print('ok')"` imprime `ok`; `git diff origin/main -- .github/workflows/ci.yml` solo añade líneas | T3, T4 (se mergea después de T15) | opencode `deepseek-v4.1-flash-free` | Opus medio + Codex |
| T17 | Cierre local de H7 (Linux) | Todo el bloque de la sección 1 en local. Snapshot real validado contra el zod: `curl -s 127.0.0.1:8765/api/v1/snapshot > /tmp/s.json` con el núcleo arriba y validar con `ReportV1.parse`. Captura de la pantalla con el núcleo real (Playwright `screenshot`). Binario Linux con UI: comando de build de la sección 6 más `smoke_binario.py` y `GET /` con `id="root"`. `curl -s -o /dev/null -w '%{http_code}' -H 'Host: evil.com' 127.0.0.1:8765/api/v1/snapshot` da `403`. `git diff --stat origin/main -- contracts core/src/companion/contract` vacío | Todo en verde; captura adjunta al PR; 403 con Host ajeno; smoke del binario con UI sale con 0 | T0 a T16 | — | Opus medio |
| T18 | Verificación en CI | Push y esperar el workflow en `main` tras los merges | `gh run watch --exit-status` sale con 0; `gh run view --json jobs --jq '.jobs[] \| "\(.name) \(.conclusion)"'` muestra `success` en `contrato-dominio`, `ui-ubuntu` y los tres `binario`. Si `ui-ubuntu` falla en Playwright: arreglo mínimo en `ui/e2e/` o `ci.yml`, nunca en `core/src/` | T17 | — | Opus medio |

Reparto de ejecutores:

| Ejecutor | Tareas |
|---|---|
| codex `gpt-6-luna` | T1, T3, T5, T10, T15 |
| sonnet | T2, T4, T6, T9, T13 |
| opencode `mimo-v2.6-flash-free` | T0 |
| opencode `flint-v1.1-free` | T7 |
| opencode `nemotron-3.5-lightning-free` | T12 |
| opencode `muse-ember-1.1-free` | T16 |
| opencode `hy4-flash-free` | T8 |
| opencode `iceman-free` | T11 |
| opencode `deepseek-v4.1-flash-free` | T14 |
| opencode `nemotron-3.5-super-vl-free` | reserva: rehacer una tarea mecánica si su ejecutor falla dos veces |
| Opus medio (validador) | revisión de cada tarea, T17 y T18 |
| Codex (revisor cruzado) | tandas 4 a 6 en las tareas que no hizo Codex |

## 6. Job `ui-ubuntu` (YAML exacto para T14)

```yaml
  ui-ubuntu:
    needs: contrato-dominio
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: 1.4.4
      - run: uv sync --locked
        working-directory: core
      - run: uv run pytest tests/domain tests/application tests/contract tests/api -q
        working-directory: core
      - run: bun install --frozen-lockfile
        working-directory: ui
      - run: bun run lint && bun run contrato:check && bun run typecheck && bun run test
        working-directory: ui
      - run: bunx playwright install --with-deps chromium
        working-directory: ui
      - run: bun run e2e
        working-directory: ui
      - run: uv run pyinstaller --noconfirm --clean --onedir --name companion --paths src --add-data ../ui/dist:ui src/companion/api/__main__.py
        working-directory: core
      - run: uv run python scripts/smoke_binario.py dist/companion/companion
        working-directory: core
      - name: binario sirve la UI
        working-directory: core
        run: |
          H=$(mktemp -d); HOME=$H dist/companion/companion & pid=$!
          for i in $(seq 60); do curl -sf http://127.0.0.1:8765/ -o index.html && break; sleep 1; done
          kill -INT $pid; wait $pid || true
          uv run python -c "assert 'id=\"root\"' in open('index.html').read(); print('ui ok')"
```

## 7. Riesgos

| Riesgo | Mitigación |
|---|---|
| Generador de zod con `$ref`, `anyOf` con null o `format` de Pydantic mal traducidos | Desreferenciado previo, tests de T4 con el ejemplo y con el snapshot real en T17; respaldo Ajv (D3) |
| Playwright en Fedora local (no soportado oficialmente) | El criterio que manda es el de CI Ubuntu (0011, decisión 10); en local, si falla la instalación, `channel: "chromium"` del sistema o ejecutar solo en CI |
| Vitest y Playwright bajo `bunx` usan Node: puede no estar en la máquina | Comprobar `node --version` en T3; si falta, se instala antes de seguir |
| Escaneo de `/snapshot` hasta 5 s | Botón Analizar con estado `analizando`; Playwright espera la recomendación con timeout amplio |
| Conflictos en `ui/package.json` y `bun.lock` entre tareas paralelas | Solo T3, T4 y T15 añaden dependencias y están en tandas distintas |
| Middleware de T2 rompe el smoke de H6 | El smoke usa Host `127.0.0.1`; T17 vuelve a correrlo |
| D1 pospone la cookie que piden 0007 y 0011 | Documentado en el contrato (T0) y la spec (T16); PR de contrato posterior con `POST /api/v1/sesion` |
| Si H7 falla, no hay MVP aunque H6 pase (0009) | Tandas cortas con merge por tarea; T17 en local antes de esperar a CI |

## 8. Preguntas tomadas por defecto

| Pregunta | Tomada | Por qué |
|---|---|---|
| ¿Token y cookie en el MVP? | No; Host y Origin | D1 |
| ¿Herramienta de zod? | `json-schema-to-zod` con `z.infer`; respaldo Ajv | D3 |
| ¿Qué es "historial"? | Zona Cuarentena | D5 |
| ¿Librería de gráficas? | No, sparkline SVG | D7 |
| ¿UI dentro del binario en los tres SO? | Solo Linux | D10 |
| ¿Abrir el navegador al arrancar? | No | D12 |
