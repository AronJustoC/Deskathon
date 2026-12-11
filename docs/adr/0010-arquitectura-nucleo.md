---
adr: 0010
titulo: "Arquitectura hexagonal del núcleo y monorepo"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0009"]
---

# Arquitectura hexagonal del núcleo y monorepo

Base: `docs/adr/0009-plan-etapa-1.md`, `docs/arquitectura/contrato-report-v1.md`, `docs/arquitectura/especificacion-backend.md`.

## Contexto

La etapa 1 reparte el trabajo en dos capas (núcleo y UI) y deja el contrato como único punto de acople (0009). Hace falta fijar la estructura del código y las herramientas antes de escribirlo, con tres sistemas operativos y un plazo corto.

## Decisión

Monorepo con núcleo Python en arquitectura hexagonal, contrato generado desde Pydantic y pruebas separadas por dependencia del sistema operativo.

## Alternativas

| # | Decisión | Porqué | Alternativa descartada | Consecuencia |
|---|---|---|---|---|
| 1 | Monorepo: `contracts/`, `core/`, `ui/`, `docs/` | Un PR toca contrato, núcleo y UI a la vez; una sola CI | Un repo por capa: PR coordinados y versiones desfasadas | Una CI más larga; hay que acotar los jobs por carpeta |
| 2 | Hexagonal: el dominio no importa psutil, FastAPI ni el sistema de archivos | Las reglas (lista protegida, umbral) se prueban sin SO y sin disco | Capas clásicas con psutil dentro de los servicios: las pruebas dependen de la máquina | Más archivos y puertos; coste inicial en un plazo corto |
| 3 | JSON Schema generado desde Pydantic v2; la UI genera tipos TypeScript | Una sola fuente de verdad; el contrato no se desincroniza | Esquema escrito a mano y tipos duplicados en la UI | Cambiar un modelo regenera esquema y tipos; el CI detecta la deriva |
| 4 | uv, FastAPI, Pydantic v2, psutil, pytest, ruff | Pocas herramientas y rápidas. FastAPI y Pydantic vienen de 0005 y 0006; uv, ruff y pytest son decisión del equipo en la sesión del 2026-12-11 (grilling arquitectura 4); ruff cubre formato y lint | pip con venv, Flask, black más flake8: más piezas y más lento | Equipo atado a uv; psutil sigue siendo el único sensor |
| 5 | CI: dominio y contrato sin depender del SO; sensores solo en la matriz | Falla rápido y barato; los sensores sí cambian por SO (macOS en runner) | Toda la suite en los tres SO: lenta y mezcla fallos de lógica con fallos de plataforma | Hay que mantener la frontera de importaciones |
| 6 | Fallo parcial: el elemento fallido se omite y se reporta; cada movimiento es atómico en el mismo disco | Un fallo no deja el plan a medias ni pierde datos | Todo o nada con reversión: complejo y arriesgado con archivos grandes | El informe de `apply` mezcla `ok` y `error`; entre discos distintos no hay atomicidad (riesgo de 0009) |

## Consecuencias

- Los puertos son el punto de prueba: un adaptador falso sustituye a psutil y al sistema de archivos.
- Cambios al contrato exigen PR acordado y subir versión si son incompatibles (0009).
- Queda por verificar: que la generación de tipos TypeScript funcione en CI, y el comportamiento de `rename` entre volúmenes.
- Fuera de esta decisión: versión de Python (por fijar) e integración con Deska (etapa 2).

## Relacionados

Depende de `0009`. Detalle técnico en `docs/arquitectura/especificacion-backend.md`.
