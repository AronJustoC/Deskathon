# Contrato `report@1`

Estado: 2026-12-11. Contrato de datos entre el núcleo y la UI. Se cambia solo por PR acordado (ADR 0009).

## Campos

| Campo | Tipo | Descripción |
|---|---|---|
| `schema` | string | Siempre `"report@1"` |
| `generado_en` | string | Fecha ISO 8601 en UTC |
| `machine_id` | string | UUID estable de la máquina |
| `report_id` | string | UUID de este informe |
| `so` | string | `linux`, `windows` o `macos` |
| `cpu.porcentaje` | number | Uso total, 0 a 100 |
| `cpu.nucleos` | integer | Núcleos lógicos |
| `ram.usado_bytes` | integer | RAM usada |
| `ram.total_bytes` | integer | RAM total |
| `disco.libre_bytes` | integer | Espacio libre |
| `disco.total_bytes` | integer | Espacio total |
| `disco.punto_montaje` | string | Punto de montaje medido |
| `procesos.total` | integer | Número de procesos |
| `procesos.top[]` | array | Procesos con más consumo |
| `procesos.top[].pid` | integer | PID |
| `procesos.top[].nombre` | string | Nombre |
| `procesos.top[].cpu_porcentaje` | number | CPU del proceso |
| `procesos.top[].memoria_bytes` | integer | Memoria residente |
| `procesos.top[].create_time` | string | Inicio, ISO 8601 UTC |
| `recomendaciones[]` | array | Qué se puede mover a cuarentena |
| `recomendaciones[].id` | string | Identificador de la recomendación |
| `recomendaciones[].tipo` | string | `cache`, `instalador` o `archivo_grande` |
| `recomendaciones[].ruta` | string | Ruta absoluta |
| `recomendaciones[].tamano_bytes` | integer | Tamaño |
| `recomendaciones[].riesgo` | string | `bajo`, `medio` o `alto` |
| `recomendaciones[].beneficio_texto` | string | Beneficio en una frase |
| `recomendaciones[].riesgo_texto` | string | Riesgo en una frase |
| `recomendaciones[].consecuencias.procesos_abiertos` | array de `{pid, nombre}` | Procesos con el archivo abierto ahora (`pid` integer, `nombre` string) |
| `recomendaciones[].consecuencias.programas` | array de `{pid, nombre}` | Solo procesos con el archivo abierto ahora; `[]` si no hay |
| `cuarentena.bytes_en_cuarentena` | integer | Bytes que hay en cuarentena |
| `cuarentena.elementos` | integer | Número de elementos en cuarentena |
| `ocupacion_disco[]` | array o `null` | Qué ocupa el disco: máximo 6 carpetas del home, de mayor a menor. Opcional (default `null`) |
| `ocupacion_disco[].nombre` | string | Solo el nombre de la carpeta, relativo al home; nunca una ruta absoluta. `"Archivos sueltos"` agrupa los archivos sueltos del home |
| `ocupacion_disco[].bytes` | integer ≥ 0 | Suma recursiva sin seguir symlinks |
| `incompleto` | boolean | `true` si el recorrido se cortó por tiempo (5 s) o por tope de entradas (200 000). Default `false` |
| `no_disponible` | object | Razón por cada campo `null` |

### Recomendaciones de sistema (opcional)

Campo nuevo y opcional, al lado de `recomendaciones[]`. Recomienda acciones sobre memoria y procesador. No cambia `report@1`: es un campo extra compatible (ver Versión).

| Campo | Tipo | Descripción |
|---|---|---|
| `recomendaciones_sistema` | array de `RecomendacionSistema` o `null` | Ausente o `null` si no hay recomendaciones de sistema |
| `recomendaciones_sistema[].id` | string | Hash estable de tipo y proceso |
| `recomendaciones_sistema[].tipo` | `TipoSistema` | Ver enum |
| `recomendaciones_sistema[].proceso` | objeto `{pid, nombre, create_time}` o `null` | `null` en reglas globales (swap, PSI) |
| `recomendaciones_sistema[].pid_padre` | integer o `null` | Solo en `proceso_zombi` |
| `recomendaciones_sistema[].metrica` | `Metrica` | Ver enum |
| `recomendaciones_sistema[].valor` | number | Lectura que disparó la regla |
| `recomendaciones_sistema[].umbral` | number | Umbral de la regla |
| `recomendaciones_sistema[].ventana_s` | integer o `null` | Ventana del promedio en segundos (PSI); `null` si la regla es una lectura puntual, como la CPU |
| `recomendaciones_sistema[].accion` | `Accion` | Ver enum |
| `recomendaciones_sistema[].reversible` | boolean | Si la acción se puede deshacer |
| `recomendaciones_sistema[].riesgo` | string | `bajo`, `medio` o `alto` |
| `recomendaciones_sistema[].beneficio_texto` | string | Beneficio en una frase |
| `recomendaciones_sistema[].riesgo_texto` | string | Riesgo en una frase |

Enums:

- `TipoSistema`: `memoria_proceso`, `cpu_sostenida`, `segundo_plano`, `proceso_zombi`, `swap_alto`, `riesgo_oom`, `presion_memoria`, `presion_cpu`.
- `Metrica`: `uss_bytes`, `cpu_porcentaje_nucleo`, `swap_porcentaje`, `ram_porcentaje`, `psi_some_avg10`, `psi_some_avg60`, `psi_full_avg60`, `procesos_zombi`.
- `Accion`: `renice`, `cerrar_proceso`, `reiniciar_padre`, `activar_zram`, `solo_informar`.

Reglas:

- `recomendaciones[]` y su `tipo` no cambian.
- La cuarentena sigue aceptando solo ids de `recomendaciones[]` (archivos).
- `recomendaciones_sistema` no se puede mover a cuarentena: no es un archivo y no tiene `ruta` ni `tamano_bytes`.

Compatibilidad:

- Un cliente v1 que ignora campos extra sigue funcionando sin cambios.
- Un cliente con validación estricta (`extra="forbid"` o `additionalProperties: false`) debe tolerar este campo antes de recibir informes que lo traigan.

## Reglas

- Umbral de recomendación: 500 MB para cachés, instaladores y archivos grandes de Descargas (decisión 15 de 0008).
- Cuarentena: nunca se borra sola; la persona la vacía a mano (decisión 8). Lo liberado se muestra como "en cuarentena", no como libre.
- No pueden ser `null`: `schema`, `generado_en`, `machine_id`, `report_id`, `so` y `no_disponible`. Tampoco `pid` y `nombre` de `procesos.top[]`, `procesos_abiertos[]` y `programas[]`, ni `id`, `tipo`, `ruta`, `tamano_bytes`, `riesgo`, `beneficio_texto` y `riesgo_texto` de `recomendaciones[]`. Motivo: un informe sin identidad no se puede ubicar.
- El resto de campos puede ser `null`. Si lo es, `no_disponible` lleva la razón con la ruta del campo como clave (p. ej. macOS sin ciertos datos).
- `machine_id` se genera una vez y se guarda como UUID local; no sale de psutil.
- `open_files()` puede dar `AccessDenied` en macOS y Linux con procesos ajenos: el campo queda `null` y `no_disponible` lleva la razón `"acceso_denegado"`.
- `open_files()` lista archivos, no carpetas: para cachés la coincidencia es por prefijo de ruta.
- `cpu_porcentaje` (sistema y por proceso) necesita dos muestras: la primera llamada a psutil devuelve 0.0 y se descarta; se toma la lectura con un intervalo entre muestras y mientras tanto el campo es `null` con razón `"sin_muestra_previa"`.
- Las consecuencias cubren solo lo abierto ahora; no incluyen dependencias pip/npm (decisión 19).
- Sin VRAM en `report@1` (decisión 2).

## Versión

- Cambios compatibles (campo nuevo opcional) se quedan en `report@1`.
- Cambios incompatibles (quitar, renombrar o cambiar el tipo de un campo) suben a `report@2`.
- La UI debe rechazar un `schema` que no conozca.

## Ejemplo

```json
{
  "schema": "report@1",
  "generado_en": "2026-12-11T15:04:05Z",
  "machine_id": "3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90",
  "report_id": "a1c4e7d2-5b36-4f18-8c9a-0d3e2f1b4a67",
  "so": "linux",
  "cpu": { "porcentaje": 23.5, "nucleos": 8 },
  "ram": { "usado_bytes": 9126805504, "total_bytes": 16777216000 },
  "disco": {
    "libre_bytes": 120259084288,
    "total_bytes": 512110190592,
    "punto_montaje": "/"
  },
  "procesos": {
    "total": 312,
    "top": [
      {
        "pid": 4821,
        "nombre": "firefox",
        "cpu_porcentaje": 12.4,
        "memoria_bytes": 1073741824,
        "create_time": "2026-12-11T09:12:00Z"
      }
    ]
  },
  "recomendaciones": [
    {
      "id": "rec-001",
      "tipo": "cache",
      "ruta": "/home/aron/.cache/pip",
      "tamano_bytes": 2147483648,
      "riesgo": "bajo",
      "beneficio_texto": "Libera 2 GB; pip vuelve a descargar lo que necesite.",
      "riesgo_texto": "Las próximas instalaciones serán más lentas.",
      "consecuencias": {
        "procesos_abiertos": [{ "pid": 5310, "nombre": "pip" }],
        "programas": [{ "pid": 5310, "nombre": "pip" }]
      }
    }
  ],
  "cuarentena": { "bytes_en_cuarentena": 0, "elementos": 0 },
  "no_disponible": {}
}
```

Ejemplo con dato ausente:

```json
{ "ram": null, "no_disponible": { "ram": "no expuesto por el sistema" } }
```

```json
{
  "recomendaciones": [{ "id": "rec-002", "consecuencias": null }],
  "no_disponible": { "recomendaciones[rec-002].consecuencias": "acceso_denegado" }
}
```

## Endpoints de la API v1

### Acceso (MVP)

- Bind en `127.0.0.1:8765`.
- `Host` debe ser `127.0.0.1` o `localhost` (cualquier puerto). Si no, 403 `acceso_denegado`.
- En métodos distintos de GET y HEAD, un `Origin` presente cuyo host no sea `127.0.0.1` ni `localhost` da 403 `acceso_denegado`. Sin `Origin` se acepta.
- `GET /` sirve la UI cuando existe `ui/dist`.
- Token y cookie de sesión quedan pospuestos (ADR 0007). Llegarán con un PR de contrato posterior (`POST /api/v1/sesion`).


| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/v1/snapshot` | Informe `report@1` actual |
| GET | `/api/v1/stream` | SSE con un `report@1` completo cada 2 s (ver sección `GET /api/v1/stream`) |
| POST | `/api/v1/plan` | Dry-run: lista exacta, riesgo y consecuencias. No toca nada |
| POST | `/api/v1/apply` | Recibe `plan_id` confirmado y mueve a cuarentena con registro JSON |
| POST | `/api/v1/restore` | Restaura desde cuarentena |
| GET | `/api/v1/quarantine` | Lista lo que hay en cuarentena |
| DELETE | `/api/v1/quarantine/{id}` | Borra definitivamente un elemento de cuarentena (ADR 0013). Solo por acción de la persona |
| DELETE | `/api/v1/quarantine` | Vacía la cuarentena. Body `{ "confirmar": true }` obligatorio; sin él, 400 `accion_no_confirmada` |
| POST / GET / DELETE | `/api/v1/analisis[/{id}]` | Job de análisis con agente: crear, consultar, cancelar |
| POST | `/api/v1/explain` | Stub hasta la etapa siguiente |

## Cuerpos

Todos son JSON.

### POST `/api/v1/plan`

Entrada: `{ "recomendaciones": ["rec-001", "rec-002"] }` (ids de recomendación).

Salida:

```json
{
  "plan_id": "9b1e...",
  "elementos": [
    {
      "id": "rec-001",
      "ruta": "/home/aron/.cache/pip",
      "tamano_bytes": 2147483648,
      "accion": "mover_a_cuarentena",
      "destino": "<cuarentena>/rec-001",
      "riesgo": "bajo",
      "consecuencias": { "procesos_abiertos": [], "programas": [] }
    }
  ]
}
```

`elementos` es el efecto exacto: lo único que `apply` tocará. No modifica nada.

### POST `/api/v1/apply`

Entrada: `{ "plan_id": "9b1e...", "confirmar": true }`. Sin `confirmar: true` responde 400.

Salida:

```json
{
  "plan_id": "9b1e...",
  "resultados": [
    { "id": "rec-001", "estado": "ok", "id_cuarentena": "q-001", "error": null }
  ]
}
```

`estado`: `ok` o `error` (con texto en `error`).

### POST `/api/v1/restore`

Entrada: `{ "id_cuarentena": "q-001" }`.

Salida: `{ "id_cuarentena": "q-001", "ruta_restaurada": "/home/aron/.cache/pip" }`. Si `id_cuarentena` no existe, responde 404 con código `elemento_no_encontrado`.

### GET `/api/v1/quarantine`

Salida:

```json
{
  "elementos": [
    {
      "id_cuarentena": "q-001",
      "ruta_original": "/home/aron/.cache/pip",
      "tamano_bytes": 2147483648,
      "movido_en": "2026-12-11T15:10:00Z"
    }
  ],
  "bytes_en_cuarentena": 2147483648
}
```

### Análisis con agente (`/api/v1/analisis`)

Jobs en memoria; el cliente consulta por polling. Modelos: `JobCreado` y `JobSalida` en `contracts/api_v1.schema.json`.

| Método | Ruta | Éxito | Errores |
|---|---|---|---|
| POST | `/api/v1/analisis` | 202 `JobCreado` (`{id, estado: "pendiente"}`) | 400 `accion_no_confirmada` (sin `consentimiento: true`), 404 `elemento_no_encontrado` (harness desconocido), 429 `limite_alcanzado` (2 pendientes) |
| GET | `/api/v1/analisis/{id}` | 200 `JobSalida` | 404 `elemento_no_encontrado` |
| DELETE | `/api/v1/analisis/{id}` | 200 `JobSalida` (cancela si está pendiente; si ya terminó, devuelve su estado) | 404 `elemento_no_encontrado` |

Entrada del POST: `{ "harness": "claude", "consentimiento": true }`.

`JobSalida`: `{ id, estado, analisis, detalle }`. `analisis` (`analisis@1`) solo con `estado: "listo"`; `detalle` trae el motivo con `estado: "error"`.

`estado`: `pendiente`, `listo`, `error`, `cancelado`. Solo `pendiente` cambia; los otros tres son finales.

### GET `/api/v1/stream`

- `Content-Type: text/event-stream`. Un evento cada 2 s; el primero, al abrir.
- Forma de cada evento: línea `event: snapshot`, línea `data: <report@1 en JSON de una línea>` y una línea en blanco. Sin `id` ni `retry`.
- Los comentarios `: ping` se ignoran.
- En el stream, `recomendaciones` y `cuarentena` van en `null`, con `no_disponible["recomendaciones"] = "solo_en_snapshot"` y `no_disponible["cuarentena"] = "solo_en_snapshot"`. Para verlas: `GET /api/v1/snapshot` y `GET /api/v1/quarantine`.
- La UI conserva las recomendaciones y la cuarentena de la última respuesta de esos endpoints, y toma del stream solo `cpu`, `ram`, `disco` y `procesos`.
- El servidor no cierra el stream: lo cierra el cliente. Al reabrir, la UI pide primero `GET /api/v1/snapshot`.
- Un SO no soportado responde 501 `no_implementado` con `ErrorBody`, antes de abrir el stream.
