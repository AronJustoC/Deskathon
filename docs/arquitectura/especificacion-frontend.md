# Especificación del frontend (etapa 1)

Estado: 2026-12-11. Decisiones en ADR 0011. Contrato en `docs/arquitectura/contrato-report-v1.md`. Par de `docs/arquitectura/especificacion-backend.md`.

## 1. Estructura

```
ui/
├── src/
│   ├── contrato/        tipos y zod generados (no editar a mano)
│   ├── api/             cliente HTTP y hook SSE
│   ├── zonas/           dashboard, recomendaciones, cuarentena
│   ├── componentes/     shadcn/ui copiados y componentes propios
│   └── textos/es.ts     todas las cadenas de la UI
├── tests/               Vitest + Testing Library
├── e2e/                 Playwright (solo job de Ubuntu)
├── biome.json
├── package.json
└── bun.lock
```

## 2. Contrato y tipos

- Fuentes: `contracts/report_v1.schema.json` (informe) y `contracts/api_v1.schema.json` (cuerpos de `plan`, `apply`, `restore`, `quarantine` y error), ambos generados por el núcleo desde Pydantic.
- Tipos TypeScript: generados desde esos dos schemas hacia `src/contrato/`.
- Validación: zod generado de los mismos schemas hacia `src/contrato/`.
- La UI rechaza cualquier `schema` distinto de `report@1` con un mensaje de versión no soportada.
- Job de CI: regenera tipos y zod y falla si el resultado difiere de lo versionado.

Herramienta: `json-schema-to-zod` (ADR 0011, decisión 2). Los tipos salen de `z.infer`.

## 3. Cliente y estado

- `api/cliente.ts`: `fetch` con `credentials: "same-origin"`; valida con zod cada respuesta antes de usarla.
- `api/useStream.ts`: abre `GET /api/v1/stream` mientras `document.visibilityState === "visible"`. Cierra con `visibilitychange`. Al reabrir, pide primero `GET /api/v1/snapshot`.
- Estado: el último `report@1` válido. Sin store global.
- Las acciones (`plan`, `apply`, `restore`) son funciones que llaman a `fetch` y devuelven el resultado validado.

## 4. Emparejamiento

Acceso pospuesto en el MVP, ver contrato, sección Acceso. El MVP no usa token ni cookie: el núcleo valida `Host` y `Origin`.

## 5. Zonas

| Zona | Contenido | Datos |
|---|---|---|
| Dashboard | CPU, RAM, disco y procesos en vivo. Botón Analizar | stream y snapshot |
| Recomendaciones | Lista con riesgo y beneficio en una frase; Ver detalle; aviso flotante de consecuencias | `recomendaciones[]` |
| Cuarentena | Historial: lista de elementos movidos con `movido_en`, tamaño y ruta original; botón restaurar | `GET /api/v1/quarantine`, `POST /api/v1/restore` |

Sin router. Una página.

## 6. Flujo de aprobación

1. La persona marca recomendaciones y pulsa "Mover a cuarentena".
2. La UI llama a `POST /api/v1/plan` con los ids.
3. Muestra un diálogo con `elementos` exacto: ruta, tamaño, acción, destino, riesgo y consecuencias.
4. El foco inicial está en Cancelar.
5. Solo al confirmar, llama a `POST /api/v1/apply` con `plan_id` y `confirmar: true`.
6. Muestra `resultados`: `ok` y `error` por elemento. Un error no oculta los demás.

## 7. Errores

- Mapa fijo `codigo` → mensaje en `textos/es.ts`: `plan_no_encontrado`, `elemento_no_encontrado`, `ruta_protegida`, `accion_no_confirmada`, `acceso_denegado`, `fuera_de_disco`, `no_implementado`.
- Formato esperado: `{"error": {"codigo", "mensaje", "detalle"}}`. El `mensaje` del servidor no se muestra.
- 401: pantalla "Vuelve a abrir el panel desde la terminal".
- Error de red: "No hay conexión con el companion" y botón reintentar manual.

## 8. Estilos

- Tailwind con tokens de color en CSS para modo claro y oscuro.
- shadcn/ui: diálogo, botón, tarjeta y aviso flotante.
- Contraste: texto secundario debe cumplir WCAG AA en ambos modos.

## 9. Pruebas

| Capa | Qué se prueba | Dónde |
|---|---|---|
| Contrato | Tipos y zod generados coinciden con lo versionado | CI Ubuntu |
| Cliente | Validación de respuestas válidas e inválidas; mapa de errores | Vitest |
| Stream | Apertura y cierre por visibilidad; snapshot al reabrir | Vitest |
| Zonas | Renderizado con datos de ejemplo; diálogo con foco inicial en Cancelar | Testing Library |
| Flujo | Analizar, aplicar, restaurar | Playwright, Ubuntu |

## 10. Empaquetado

- `bun run build` produce `ui/dist/`.
- El núcleo sirve `dist/` como estáticos y lo incluye en PyInstaller.
- **No verificado:** que bun y el build de Vite funcionen igual en Windows y macOS.

## 11. CI (propuesta)

- Job `ui-ubuntu`: biome, tipos, zod, Vitest, build, Playwright y binario con UI (solo Linux).
- Job `ui-empaquetado` (matriz ubuntu, windows, macos): build y prueba de arranque del binario.
- Nombres de jobs: propuesta, igual que en la especificación del backend.

## 12. No verificado

- Empaquetado con bun en Windows y macOS.

## Decisiones confirmadas en la sesión

Tipos desde JSON Schema; zod al entrar; estado con hook SSE; stream solo con pestaña visible; token por URL de un solo uso; una página sin router; Tailwind + shadcn/ui; Vitest en todas las plataformas y Playwright solo en Ubuntu; bun; Biome; diálogo de aprobación con lista exacta; mapa de errores y pantalla de sesión; solo español.
