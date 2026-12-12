---
adr: 0011
titulo: "Arquitectura del frontend de la etapa 1"
fecha: 2026-12-11
estado: propuesta
relacionados: ["0006", "0007", "0008", "0009", "0010"]
---

# Arquitectura del frontend de la etapa 1

Base: `docs/arquitectura/contrato-report-v1.md`, `docs/arquitectura/especificacion-backend.md`, `docs/arquitectura/especificacion-frontend.md`.

## Contexto

El núcleo ya fija el contrato `report@1` y la API v1 (0010). La UI debe consumir ese contrato sin duplicarlo, con un flujo de aprobación explícito y un solo proceso servido por el núcleo (0007). Hace falta fijar herramientas y límites antes de escribir `ui/`.

## Decisión

React + Vite + TypeScript en `ui/`, con tipos y validación generados desde el mismo JSON Schema que valida el backend. Estado con un hook SSE y `fetch`. Una página con tres zonas. Aprobación por diálogo con la lista exacta del plan.

## Alternativas

| # | Decisión | Porqué | Alternativa descartada | Consecuencia |
|---|---|---|---|---|
| 1 | Tipos TypeScript desde `contracts/report_v1.schema.json` y `contracts/api_v1.schema.json` | Son los mismos archivos que valida el backend en CI; un cambio de contrato rompe la UI al compilar. `api_v1` cubre los cuerpos de `plan`, `apply`, `restore` y `quarantine` | Tipos desde OpenAPI de FastAPI: exige arrancar el servidor para generar | La CI compara que los tipos estén al día |
| 2 | Validación en tiempo de ejecución con zod generado del mismo schema | Los tipos no existen al ejecutar; un informe pegado o un SSE malformado debe fallar con error claro | Solo tipos: una respuesta distinta rompe la pantalla sin aviso | Dependencia de generación de zod. Herramienta: `json-schema-to-zod`; tipos con `z.infer`, sin segundo generador |
| 3 | Estado con hook SSE y `fetch`, sin librería | El flujo es lineal: un informe vivo y acciones puntuales | TanStack Query o Zustand: capas que el MVP no pide | Si el flujo crece, se reevalúa |
| 4 | Stream SSE solo mientras la pestaña está visible | El companion no emite a una pestaña oculta; la UI no distorsiona la CPU que mide | Stream siempre abierto: gasto inútil | Al volver a la pestaña hay un snapshot inicial antes del stream |
| 5 | Emparejamiento por URL con token de un solo uso; canje por cookie `HttpOnly` y reemplazo de URL | Cumple 0007 sin que el token quede en el historial | Código manual: más pasos para la persona | El token viaja una vez por la URL |
| 6 | Una página con tres zonas, sin router | Son tres vistas del mismo estado | React Router: rutas que no aportan | Enlaces directos a una zona no existen en la etapa 1 |
| 7 | Tailwind + shadcn/ui | Diálogo y foco accesibles; tokens para modo claro y oscuro | Solo Tailwind o CSS Modules: más trabajo de accesibilidad y consistencia | Dependencia de componentes copiados al repo |
| 8 | Aprobación: `/plan`, lista exacta en diálogo, `/apply` solo al confirmar | Cumple la decisión 6 de 0008 y el contrato de `plan` | Confirmación simple sin lista: la persona aprueba a ciegas | Un clic más que una confirmación simple |
| 9 | Errores por mapa fijo de `codigo`; 401 sin reintento | El token de un solo uso no se repite; los textos son de la UI | Mostrar el mensaje crudo: idioma y tono del backend | Hay que mantener el mapa al añadir códigos |
| 10 | Pruebas: Vitest + Testing Library en todas las plataformas; Playwright solo en Ubuntu | Rápido en la matriz; el navegador se arranca una vez | Playwright en tres SO: tiempo de CI y runners sin necesidad | El empaquetado en Windows y macOS no prueba el flujo completo |
| 11 | Gestor de paquetes bun; lint y formato con Biome | bun 1.4.4 ya está instalado en la máquina de referencia; Biome es un binario para lint y formato | npm: más conocido. ESLint + Prettier: más configuración | Riesgo: empaquetado con bun en Windows y macOS no verificado |
| 12 | Solo español, textos en un módulo | El jurado y la persona usuaria escriben en español; sin librería i18n | Español e inglés desde ya: duplica revisión | Traducir después exige tocar un archivo |

## Consecuencias

- La UI rechaza un `schema` que no conozca (contrato `report@1`).
- Cambios de contrato obligan a regenerar tipos y zod; la CI lo detecta.
- Una acción nunca se dispara sin pasar por `/plan`.
- Queda por verificar: el empaquetado de `ui/` con bun en Windows y macOS.
- El binario con UI se empaqueta solo en Linux, en el job `ui-ubuntu`; la matriz de binarios de H6 no cambia.
- Fuera de esta decisión: integración con Deska (etapa 2), historial de lecturas (etapa 2) y gráficas de Deska.

## Relacionados

Depende de `0006` (stack), `0007` (un núcleo por máquina y emparejamiento), `0008` (decisiones 5, 6, 8 y 19), `0009` (contrato y reparto por capas) y `0010` (monorepo y hexagonal). Detalle técnico en `docs/arquitectura/especificacion-frontend.md`.
