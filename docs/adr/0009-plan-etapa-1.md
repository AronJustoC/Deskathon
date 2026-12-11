---
adr: 0009
titulo: "Plan etapa 1: companion sin integración con Deska"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0007", "0008"]
---

# Plan etapa 1: companion sin integración con Deska

Base: `docs/adr/0007-arquitectura-tipo-t3.md`, `docs/adr/0008-decisiones-grilling-mvp.md`, `docs/arquitectura/idea-final.md`, `docs/arquitectura/contrato-report-v1.md`.

## Contexto

Equipo de dos. La etapa 1 entrega el companion funcionando solo, sin Deska. Hay que repartir el trabajo sin pisarse y con criterios verificables.

## Decisión

### Alcance

- Núcleo local, un proceso por máquina, API en `127.0.0.1`.
- UI React + Vite servida por el núcleo.
- Cuarentena y restauración.
- Tres sistemas operativos (macOS probado en runner).
- Sin VRAM. Sin integración con Deska (etapa 2).

### Reparto por capas (decisión del equipo)

| Persona | Capa | Entrega |
|---|---|---|
| A | Núcleo Python | Sensores psutil, reglas, lista protegida, cuarentena, restauración, API FastAPI, SSE, cookie de sesión |
| B | UI y empaquetado | React + Vite en TypeScript: dashboard, botón Analizar, recomendaciones con "Ver detalle", aviso flotante de consecuencias, historial. PyInstaller y matriz de runners Linux, Windows, macOS |

Ambos pueden tocar el contrato solo por PR acordado.

### Paso 0 (ambos, primero)

Fijar el contrato `report@1` y la lista de endpoints en `docs/arquitectura/contrato-report-v1.md`. Sin esto no se empieza.

Reglas fijadas en el contrato:

- Umbral de 500 MB para cachés, instaladores y archivos grandes de Descargas (decisión 15 de 0008).
- Campo `cuarentena: {bytes_en_cuarentena, elementos}`; la cuarentena nunca se borra sola (decisión 8).
- `consecuencias.procesos_abiertos` y `programas` son `[{pid, nombre}]` solo de procesos con el archivo abierto ahora (decisión 19).
- Cuerpos definidos para `plan`, `apply`, `restore` y `quarantine`.

### Flujo

Rama corta por tarea, PR a `main`, revisión rápida (decisión 18 de 0008).

### Hitos

| Hito | Criterio verificable |
|---|---|
| H1 | Contrato fijado y mergeado |
| H2 | `GET /api/v1/snapshot` devuelve CPU, RAM, disco y procesos |
| H3 | Recomendaciones y cuarentena con registro JSON |
| H4 | Restauración con un comando |
| H5 | La UI consume la API en vivo por SSE |
| H6 | Binario que arranca en los tres runners |
| H7 | Ciclo completo en Linux (criterio de MVP, decisión 13) |

## Fuera de etapa 1

- Integración con Deska: panel, `agent.actions`, plan B de informe.
- VRAM.
- Dependencias de paquetes pip/npm.
- Remoto con collector.

## Riesgos

- PyInstaller en Windows y macOS.
- Permisos de procesos ajenos en macOS y Linux (`AccessDenied` de psutil).
- Mover entre discos distintos (la cuarentena en otro volumen copia en vez de renombrar).

## Consecuencias

El reparto por capas hace del contrato el único punto de acople: cualquier cambio exige PR acordado. Si H7 falla, no hay MVP aunque H6 pase.

## Relacionados

Se apoya en `0007` (arquitectura) y `0008` (alcance del MVP).
