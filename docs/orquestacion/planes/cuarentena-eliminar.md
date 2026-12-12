# Plan: eliminar definitivamente desde Cuarentena

> **ESTADO: requiere aprobación de la persona antes de ejecutar.** Ninguna tarea arranca sin su visto bueno.

## Resumen

Hoy la cuarentena solo restaura (`FsQuarantine` no tiene borrado; decisión 8: nunca se borra sola, la persona la vacía a mano).
Se añade borrado definitivo solo por acción explícita: (a) un elemento con confirmación y (b) "Vaciar cuarentena" con confirmación.

## Supuestos

- La persona eligió ambas opciones, (a) y (b).
- Endpoints nuevos (propuesta):
  - `DELETE /api/v1/quarantine/{id_cuarentena}` → `{ "id_cuarentena", "bytes_liberados" }`; 404 `elemento_no_encontrado`.
  - `DELETE /api/v1/quarantine` con cuerpo `{ "confirmar": true }` → `{ "eliminados": n, "bytes_liberados" }`; sin `confirmar`, 400 `accion_no_confirmada`.
- Errores con el formato actual `{error:{codigo,mensaje,detalle}}`.
- Nada llama al borrado de forma automática: sin cron, sin TTL, sin borrado en `/apply`.

## Tareas

1. **Contrato** — ejecutor
   - Archivos: `docs/arquitectura/contrato-report-v1.md`, `core/src/companion/contract/api_v1.py`, `core/tests/contract/test_api_v1.py`, ADR en `docs/adr/` que amplíe la decisión 8.
   - Aceptación: modelos validados por tests; contrato documenta los 2 endpoints, códigos de error y que el borrado es solo manual; `python3 docs/adr/adr.py --check` pasa.
   - depende_de: —

2. **Adaptador: `eliminar(id)` y `vaciar()`** — ejecutor
   - Archivos: `core/src/companion/adapters/cuarentena_fs.py`, `core/src/companion/application/ports.py`, `core/tests/adapters/test_cuarentena_fs.py`.
   - Reglas: tomar `self._lock`; validar con `realpath` que la ruta esté bajo la raíz de cuarentena y no sea la raíz (si no, `ACCESO_DENEGADO`); borrar enlace con `unlink`, directorio con `shutil.rmtree` (no sigue symlinks); si el archivo ya no existe, limpiar la entrada; actualizar `registro.json`; `vaciar` solo itera entradas del registro, nunca `rmdir` de la raíz.
   - Aceptación (tests): borra elemento y entrada; id inexistente → 404; ruta fuera de la raíz se rechaza y el archivo queda intacto; symlink dentro que apunta afuera: se borra el enlace, el destino sigue; `vaciar` deja registro en `[]`.
   - depende_de: 1

3. **Casos de uso y API** — ejecutor
   - Archivos: `core/src/companion/application/cuarentena.py`, `core/src/companion/api/app.py`, `core/tests/application/test_cuarentena.py`, `core/tests/api/test_cuarentena_api.py`.
   - Aceptación: DELETE de un id → 200 y desaparece de `GET /quarantine`; id inexistente → 404 con formato de error; vaciar sin `confirmar:true` → 400 `accion_no_confirmada`; vaciar con confirmación → `bytes_en_cuarentena` = 0.
   - depende_de: 2

4. **Cliente UI** — ejecutor
   - Archivos: `ui/src/api/cliente.ts` (`eliminarDeCuarentena(id)`, `vaciarCuarentena()`).
   - Aceptación: typecheck y biome en verde; `mensajeDeError` muestra los códigos nuevos.
   - depende_de: 3

5. **Zona Cuarentena: botones y confirmaciones** — ejecutor
   - **Bloqueada hasta que la persona apruebe el boceto** (artifact `8594d664-fb8e-4434-a889-23a18c09c789`).
   - Archivos: `ui/src/zonas/Cuarentena.tsx`, `ui/src/textos/es.ts` (ajustar `cuarentena_nota` para que siga siendo cierto), `ui/src/App.tsx`.
   - Aceptación: "Eliminar" por fila abre confirmación con ruta y tamaño; "Vaciar cuarentena" abre confirmación con número de elementos y bytes; cancelar no llama a la API; tras confirmar se refresca la lista; botón desactivado con lista vacía; foco y teclado accesibles; captura coincide con el boceto aprobado.
   - depende_de: 4 y aprobación del boceto

6. **Validación final** — validador (Opus, esfuerzo medio, distinto del ejecutor)
   - Archivos: solo lectura del diff completo.
   - Aceptación: tests de core y UI en verde; `adr.py --check` en verde; ninguna ruta de código llama a eliminar/vaciar sin acción de la persona; contención en la raíz y manejo de symlinks revisados; prueba manual en UI con captura; dictamen APROBADO o RECHAZADO con hallazgos concretos.
   - depende_de: 5

## Criterio de aceptación global

- La persona puede borrar 1 elemento o vaciar la cuarentena, siempre con confirmación explícita.
- Imposible borrar fuera de la raíz registrada, ni siguiendo symlinks.
- Contrato, ADR y tests actualizados; errores en formato `{error:{codigo,mensaje,detalle}}`.
- Ningún borrado automático.

## Ciclo

- Tope: 3 ciclos ejecutor → validador por tarea. Si se agotan, se escala a la persona.
- Ningún agente sube cambios ni hace merge. Eso lo confirma la persona.
