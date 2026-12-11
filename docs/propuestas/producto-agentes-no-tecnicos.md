# Encargos: producto para personas no técnicas sobre Deska

Base: `docs/reglas-concurso/informacion-elemental.md` (reto y rúbrica) y `docs/plataforma-deska/deska-paneles.md` (paneles). Releí deska.dev/agents, /dex-agents y /docs/agents con WebFetch el 2026-12-10. Abreviaturas de fuente: AGP = /agents, DEX = /dex-agents, AG = /docs/agents, PAN = `docs/plataforma-deska/deska-paneles.md`.

## 1. Idea de producto

**Problema.** Una persona que no programa sí puede pedirle algo a un agente, pero lo que recibe es texto en un chat, no el trabajo hecho. Además, armar el entorno (CLI, cuenta, modelo) la frena antes de empezar.

**Usuario objetivo.** Un adulto no técnico que ya tiene Deska instalado, porque alguien del equipo o de la familia se lo dejó listo. Organiza cosas del hogar o de un negocio pequeño.

**Producto.** "Encargos" es un panel de Deska con plantillas de trabajo completo. El usuario llena un formulario corto y pulsa "Encargar". El pedido llega a una tarea supervisada de Deska (Dex también puede usar las acciones `write`), que investiga y decide. Luego escriben el resultado dentro del panel mediante acciones `write`. El usuario recibe un entregable terminado (tablero, lista o archivo) y puede guardarlo con `deska.files.save`.

Flujos de "pide X, recibe X terminado":

1. **Viaje de fin de semana.** Entrada: origen, fechas, presupuesto y gustos. Salida: un itinerario por día con costos estimados y checklist de equipaje en el panel. También se exporta como archivo.
2. **Menú semanal y súper.** Entrada: personas, restricciones y presupuesto. Salida: un menú de 7 días y la lista de compras agrupada por pasillo, con casillas para marcar.
3. **Fiesta o evento chico.** Entrada: tipo, invitados, fecha y presupuesto. Salida: cronograma, presupuesto por partida, lista de tareas con responsable y texto de invitación copiable (`clipboard-write`).

Encaje con la rúbrica: el resultado terminado (30) es el tablero lleno. Que los agentes hagan el trabajo (25) se ve en las acciones `write` que ejecutan. El ángulo de consumidor (20) es el formulario sin prompt. Panel más acciones reutilizables suman el extra +10 (7 + 3).

## 2. Lo que le falta a Deska (gaps)

| # | Gap | Estado | Fuente |
|---|---|---|---|
| 1 | **El panel no puede pedirle trabajo a un agente por sí solo.** Solo ofrece contenido ("Send to task"). El usuario confirma el destino y pulsa el botón, porque el panel no puede pulsarlo. | Confirmado | AG |
| 2 | **La IA no viene incluida para el no técnico.** Los agentes corren con la CLI y la cuenta del usuario, y "Deska no vende acceso a modelos". La excepción es Deska Harness, con tokens incluidos si el plan los trae. Sin plan ni CLI, el usuario no puede ejecutar nada. | Confirmado | AG, AGP |
| 3 | Un panel con `agent` no puede usar `network`, `embeds`, `signedInEmbeds`, `account` ni `open-url`. Los datos externos los consigue el agente con sus propias herramientas, no el panel. | Confirmado | /docs/panel-mcp |
| 4 | Dex nunca usa acciones `read`. Solo las tareas supervisadas leen el panel, y cada lectura pausa la tarea para aprobación. | Confirmado | AG, /docs/panel-mcp |
| 5 | Agentes de terminal, tareas de otra computadora y tareas de otra cuenta no llegan al panel. No hay colaboración por agente entre cuentas. | Confirmado | AG |
| 6 | El historial de acciones del panel guarda solo las últimas 20 y se borra al reiniciar Deska. No hay historial durable de entregas. | Confirmado | AG |
| 7 | La ejecución programada existe (Automations, con historial de ejecuciones), pero solo en esta computadora y con Deska abierto. No se documenta que una automatización pueda apuntar al MCP de un panel. | Existe con límites; el enlace con paneles es **suposición** | AG |
| 8 | Los creadores no pueden vender ni cobrar ("There are no creator sales or payments yet"). | Confirmado | /docs/store |
| 9 | No hay onboarding guiado para no técnicos: instalar la CLI pasa por Marketplace "paso a paso". No existen plantillas de encargo de punta a punta; los Packs de Dex traen un plan de ejemplo, pero no un entregable. | **Suposición** (inferida de lo que las páginas no dicen) | AGP, DEX |
| 10 | No hay vista de "seguimiento de entregas" para usuarios finales. El Inbox (Needs you, Working, Landed) está pensado para tareas de código. | **Suposición** | AGP |
| 11 | No se documenta si las llamadas MCP del panel consumen tokens. | Confirmado que no está documentado | AG |

**Consecuencia para el diseño:** el usuario hace al menos tres clics: "Encargar" en el panel, "Send to task" en la franja del panel y confirmar el destino (una tarea del proyecto o un borrador de New task). Después, el turno se pausa para aprobaciones. La promesa de "sin configurar nada" depende de que Deska Harness tenga tokens incluidos. Hay que decirlo en el video y en el README.

## 3. Arquitectura del panel

**panel.json** (extracto; los campos se sacaron de PAN §3):

```json
{
  "schema": 1, "id": "encargos", "name": "Encargos", "version": "0.1.0",
  "description": "Pide un viaje, un menú o una fiesta y recíbelo terminado.",
  "author": "...", "icon": "icon.svg", "category": "productivity", "sdk": 8,
  "permissions": ["agent", "notify", "clipboard-write"],
  "agent": {
    "summary": "Tablero de encargos: lee pedidos pendientes y escribe el entregable.",
    "actions": [
      { "name": "read_pending", "kind": "read", "description": "...", "input": {}, "output": {} },
      { "name": "set_status", "kind": "write", "description": "...", "input": {} },
      { "name": "write_section", "kind": "write", "description": "...", "input": {} },
      { "name": "add_items", "kind": "write", "description": "...", "input": {} },
      { "name": "finish_order", "kind": "write", "description": "...", "input": {} }
    ]
  },
  "contributes": {
    "panel": { "entry": "index.html", "scope": "workspace" },
    "extras": { "title": "Encargos", "sizes": ["compact", "regular"] }
  }
}
```

- **sdk 8:** `agent` solo exige sdk 4, pero `agent.summary`, `sync` y `rooms` exigen sdk 8 (desktop 2.9.0). Ver la Revisión, punto de contradicciones.
- **Network:** ninguna. Es obligatorio, porque `agent` excluye `network` (/docs/panel-mcp). Todo dato externo lo busca el agente.
- **Esquemas:** strings con `maxLength` obligatorio (1-4.000), arrays con `maxItems` obligatorio (1-100), objetos de hasta 32 propiedades, 4 niveles, y sin `pattern`, `$ref`, `oneOf` ni `minLength` (/docs/panel-mcp).
- **Por qué casi todo es `write`:** Dex solo usa acciones `write`. Por eso cada `write` debe cargar todo el contexto que el agente necesita. `read_pending` queda para las tareas supervisadas.

**Flujo de llamadas:**

1. El usuario llena el formulario. El panel guarda el pedido en `deska.storage` con estado `pendiente`.
2. El panel llama a `deska.agent.offer({ text })` (firma real `{ text, files }`): habilita el botón "Send to task" con texto de hasta 8.000 caracteres y hasta 6 imágenes (/docs/panel-mcp). El texto es un prompt armado desde la plantilla, con las instrucciones y los nombres de las acciones. El panel no puede enviarlo: el usuario pulsa "Send to task", ve el contenido y el destino, y confirma. El texto llega como siguiente mensaje de una tarea supervisada de esta computadora, no a Dex.
3. El agente trabaja y llama a `set_status`, `write_section`, `add_items` y `finish_order`. El panel escucha `deska.on('agent.action')` (registrado **antes** de `ready()`), valida, persiste y responde con `deska.agent.respond(callId, {ok})` en menos de 30 s (PAN §5, §9).
4. `finish_order` dispara `deska.notify` y deja el tablero listo para exportar con `deska.files.save`, que necesita un clic del usuario.

**Datos:** `deska.storage` (32 MB por valor desde sdk 7; 50 MB por paquete, 5 MB en prueba). Una clave por pedido y una para el índice. `sync` sí tiene API (`sync.get/set/remove/keys/usage`, permiso `sync`, sdk 8): 64 KB por valor y 256 KB por panel, exige sesión iniciada y no funciona en prueba (/docs/panel-sdk). No lo uso en el MVP. La colaboración (por ejemplo, la familia marcando la lista del súper) iría por `rooms` (`rooms.doc.get/apply`, permiso `rooms`, sdk 8). Es compatible con `agent`, pero toda versión con `rooms` espera revisión de Deska (/docs/panel-rooms). Queda para la fase 2.

**Extras y lienzo:** `contributes.extras` muestra el pedido activo con `extras.set({state:"Buscando vuelos", progress:0.4})`, que se actualiza en cada `set_status`. El panel vive en el lienzo junto a la tarea del agente, así que el usuario ve ambos. No hace falta tenerlo abierto, porque Deska lo arranca oculto para responder (AG). Esa página oculta tiene 15 s para llamar a `ready()`, hay como máximo 2 a la vez y se cierra tras 60 s sin acciones (/docs/panel-mcp).

## 4. Extensiones para usuarios avanzados

- **Consumidores de acciones:** cualquier tarea supervisada de esta computadora, en cualquier proyecto, puede llamar a `add_items` o `write_section`, y Dex también, porque son `write`. Un panel no puede llamar acciones de otro panel: entre marcos solo existe `deska.send`, dentro del mismo paquete. Ejemplo válido: un agente de recetas que escribe en la lista del súper de Encargos. Esto cuenta para los +3 del extra.
- **Plantillas propias:** un usuario avanzado define una plantilla nueva (campos y prompt) guardada en `storage`, sin publicar una versión nueva del panel.
- **Plan de Dex de varios pasos:** un pack con agentes como "Investigador", "Presupuestador" y "Redactor", cuyo último paso escribe en Encargos (DEX: hasta 8 pasos con dependencias).
- **`goesWith`:** declara paneles complementarios (máximo 6 ids). Deska los usa para las sugerencias "For you" en la computadora del usuario (/docs/panel-manifest).
- **Embeds:** **no aplican** a Encargos, porque `agent` los prohíbe. Un panel hermano sin `agent` podría mostrar sitios externos (por ejemplo, reservas) y comunicarse por `deska.send` solo dentro del mismo paquete.

## 5. Riesgos

| Riesgo | Mitigación |
|---|---|
| Sandbox: sin `localStorage`, popups, `alert`, wasm, `eval`, CDN ni fuentes remotas (/docs/panel-sandbox) | JS plano, `deska.storage`, diálogos propios en el DOM y fuentes woff2 dentro del paquete. Probar siempre la carpeta real, no localhost. |
| Límites: argumentos de 64 KB por llamada, 20 llamadas/s, `notify` 1 cada 10 s, respuesta del agente en 30 s | Partir las secciones grandes en varias `write_section` y agrupar `add_items` (`maxItems` ≤ 100). |
| Revisión de Deska: todo panel con `agent` pasa revisión (PAN §8); podría no publicarse antes del sábado | Para el jurado basta "Load a folder" más un README de instalación. Enviar a revisión el viernes. |
| Dependencia de la IA del entorno: sin CLI ni tokens de Harness no pasa nada (gap 2) | Mostrar un estado vacío con instrucciones. En el video, usar Harness o Claude Code ya configurado. |
| El agente ignora las acciones o escribe basura | Validar cada `input` y responder `{ok:false,error:"invalid"}`. Un pedido sin `finish_order` queda "en curso" con un botón para reenviar. |
| Tras declarar `agent` en un id, ninguna versión posterior puede añadir `network`, `embeds`, `signedInEmbeds`, `account` ni `open-url`, aunque quite `agent` (/docs/panel-mcp) | Si algún día hace falta red, crear un panel hermano con otro id. Decidirlo hoy. |
| Privacidad: los pedidos incluyen datos personales (fechas, presupuesto, familia) | Todo queda local (AG: "se queda en esta computadora" salvo rooms/sync). No pedir datos innecesarios y decirlo en la descripción. |

## 6. Plan por fases

**MVP (2 días, cierre sábado 12:00)**

| Fase | Entregable verificable | Ejecutor |
|---|---|---|
| 0. Diseño (jue) | `panel.json` final con esquemas de las 5 acciones y 3 prompts de plantilla | Opus |
| 1. Esqueleto (jue) | El panel carga en "Load a folder" en ambos temas, con el formulario y el pedido guardado en `storage` | Sonnet |
| 2. Agente (vie mañana) | El flujo Menú semanal funciona de punta a punta: offer, confirmación, acciones `write` y tablero lleno | Sonnet |
| 3. Extras y export (vie) | El progreso se ve en Extras y `files.save` exporta el entregable | Sonnet |
| 4. Plantillas 2 y 3 (vie) | Viaje y Fiesta con sus prompts y textos de UI | Haiku (textos), opencode (cablear la plantilla) |
| 5. Revisión (vie noche) | Checklist del sandbox, límites y errores revisado sobre el diff | Opus |
| 6. Entrega (sáb) | README de instalación, screenshots en `screenshots/`, video de 2 min, descripción y envío a revisión | Haiku (README y descripción), humano (video) |

**Fase 2 (después del hackathon)**

- Colaboración con `rooms`: lista compartida con 2 a 16 miembros. Ejecutor: Sonnet; diseño de la sincronización: Opus.
- Encargos recurrentes ("menú cada domingo") con Automations, después de verificar si una automatización puede llegar al MCP del panel. Ejecutor: Opus para investigar, Sonnet para implementar.
- Historial durable de entregas en `storage`, con versiones por pedido. Ejecutor: opencode.
- Editor de plantillas para usuarios avanzados y un pack de Dex publicado. Ejecutor: Sonnet, más Haiku para las plantillas.

## 7. Preguntas abiertas

1. ¿Tendremos Deska Harness con tokens incluidos para la demo, o usamos un Claude Code ya autenticado?
2. ¿Cuál de los 3 flujos va al video como protagonista? (Propongo Menú semanal: es el más rápido y el más verificable.)
3. ¿El jurado puede probar un panel cargado desde carpeta, o hace falta que esté publicado?

## 8. Fuentes

- /home/aron/2027/Deskathon/docs/reglas-concurso/informacion-elemental.md
- /home/aron/2027/Deskathon/docs/plataforma-deska/deska-paneles.md
- https://deskathon.deska.dev/
- https://deska.dev/agents
- https://deska.dev/dex-agents
- https://deska.dev/docs/agents
- https://deska.dev/docs/panel-mcp
- https://deska.dev/docs/panel-extras
- https://deska.dev/docs/panel-errors
- https://deska.dev/docs/panel-rooms
- https://deska.dev/docs/panel-publishing
- https://deska.dev/docs/panel-debugging
- https://deska.dev/docs/store
- https://github.com/0xPasho/deska-panels-examples
- https://deska.dev/docs/panel-manifest
- https://deska.dev/docs/panel-sdk
- https://deska.dev/docs/panel-sandbox
- https://deska.dev/docs/dex-tickets
- https://deska.dev/docs/agent-threads
- https://deska.dev/ask-deska

## Revisión (2026-12-10, verificada con WebFetch)

| # | Afirmación original | Veredicto | Fuente |
|---|---|---|---|
| 1 | El panel no puede pulsar "Send to task"; solo ofrece contenido | Confirmada | /docs/agents, /docs/panel-mcp |
| 2 | Deska no vende acceso a modelos; Harness con tokens incluidos si el plan los trae | Confirmada | /docs/agents |
| 3 | `agent` excluye `network`, `embeds`, `account`, `open-url` | Corregida: falta `signedInEmbeds` | /docs/panel-mcp |
| 4 | Dex nunca usa acciones `read` | Confirmada (además, las lecturas pausan la tarea para aprobación) | /docs/panel-mcp, /docs/agents |
| 5 | Agentes de terminal, otras computadoras y otras cuentas no llegan al panel | Confirmada | /docs/panel-mcp, /docs/agents |
| 6 | Historial de 20 acciones que se borra al reiniciar | Confirmada | /docs/panel-mcp, /docs/agents |
| 7 | Automations solo en esta computadora y con Deska abierto; no se documenta enlace con MCP de panel | Confirmada (sigue siendo suposición que lleguen al panel) | /docs/agents |
| 8 | Creadores no pueden cobrar; "no hay cuotas por panel" | Corregida: se quitó "cuotas" (sí hay cuotas de publicación, p. ej. 100 versiones por panel) | /docs/store, /docs/panel-publishing (vía PAN §8) |
| 9 | CLI se instala por Marketplace paso a paso; los Packs traen plan de ejemplo | Confirmada | /agents, /dex-agents |
| 10 | Inbox con Needs you, Working, Landed | Confirmada (también Idle) | /agents, /docs/agent-threads |
| 11 | No se documenta si las llamadas MCP gastan tokens | Confirmada | /docs/panel-mcp, /docs/agents |
| 12 | "Dos clics (Encargar y confirmar)" | Corregida: al menos tres (Encargar, Send to task, confirmar destino) y luego aprobaciones | /docs/agents, /docs/panel-mcp |
| 13 | `deska.agent.offer({texto})`; "Deska abre la confirmación" | Corregida: la firma es `{ text, files }`; el usuario pulsa "Send to task" y confirma; va a una tarea, no a Dex. Texto ≤8.000 y ≤6 imágenes confirmado | /docs/panel-sdk, /docs/panel-mcp |
| 14 | Registrar `agent.action` antes de `ready()`; responder en 30 s | Confirmada | /docs/panel-mcp |
| 15 | Esquemas: `maxLength`, `maxItems`, sin `pattern` ni `$ref`; `maxItems` ≤ 100 | Confirmada y ampliada (32 propiedades, 4 niveles, sin `oneOf`/`minLength`) | /docs/panel-mcp |
| 16 | `storage`: 32 MB por valor, 50 MB por paquete | Confirmada con matiz: 32 MB desde sdk 7; cuota de 5 MB en prueba | /docs/panel-sdk |
| 17 | "`sync` no tiene API documentada" | Corregida: existe `sync.*` (permiso `sync`, sdk 8, 64 KB/valor, 256 KB/panel, requiere sesión) | /docs/panel-sdk |
| 18 | `rooms` (permiso `rooms`, sdk 8) es compatible con `agent`; 2 a 16 miembros | Confirmada; se añadió que toda versión con `rooms` pasa revisión | /docs/panel-rooms |
| 19 | `extras.set({state, progress})`; `sizes` compact/regular | Confirmada | /docs/panel-sdk, /docs/panel-manifest |
| 20 | Deska arranca el panel oculto para responder | Confirmada (15 s para `ready`, máx. 2, cierra a los 60 s) | /docs/panel-mcp, /docs/agents |
| 21 | "Otros paneles pueden llamar a `add_items`" | Corregida (API inventada): un panel no llama acciones de otro; solo agentes (tareas supervisadas y Dex para `write`) | /docs/panel-mcp, /docs/panel-sdk |
| 22 | Plan de Dex de hasta 8 pasos con dependencias | Confirmada | /dex-agents |
| 23 | `goesWith`: máx. 6 ids, semántica no leída | Corregida: se usa para sugerencias "For you" | /docs/panel-manifest |
| 24 | `deska.send` solo dentro del mismo paquete | Confirmada | /docs/panel-sdk |
| 25 | Sandbox sin `localStorage`, popups, `alert`, wasm, `eval`, CDN ni fuentes remotas | Confirmada | /docs/panel-sandbox |
| 26 | Límites: 64 KB por llamada, 20 llamadas/s, `notify` 1 cada 10 s, 30 s de respuesta | Confirmada | /docs/panel-sdk, /docs/panel-errors (vía PAN) |
| 27 | "`agent` es irreversible: no se pueden añadir `network` ni `account` después" | Corregida: sí se puede quitar `agent`, pero nunca añadir los cinco permisos excluidos | /docs/panel-mcp |
| 28 | Lo que el agente entrega al panel queda local salvo rooms/sync | Confirmada | /docs/agents |
| 29 | Todo panel con `agent` pasa revisión | Confirmada | /docs/panel-publishing (vía PAN §8) |
| 30 | `files.save` necesita un clic del usuario | Confirmada con matiz: exige foco y abre el diálogo de guardado; el ejemplo lo llama desde un clic | /docs/panel-sdk, /docs/panel-sandbox |

**Contradicciones con `plataforma-deska/deska-paneles.md` y entre páginas de deska.dev:**

1. **sdk de `agent`.** `plataforma-deska/deska-paneles.md` (tabla §3 y contradicción 1) dice que `agent` exige sdk 8 "y no 4". Es al revés de lo que dice /docs/panel-mcp: el permiso `agent` exige sdk 4 y solo `agent.summary` exige sdk 8 (desktop 2.9.0). /docs/panel-manifest y /docs/panel-sdk también dicen 4. Encargos usa `summary`, así que `"sdk": 8` es correcto aquí.
2. **Última versión de sdk.** /docs/panel-manifest lista niveles hasta sdk 6, pero /docs/panel-sdk y /docs/panel-mcp usan sdk 7 y 8. La tabla del manifiesto parece desactualizada.
3. **`sync`.** `plataforma-deska/deska-paneles.md` (§4, §10) lo da como no aclarado. /docs/panel-sdk sí lo documenta como API y permiso (sdk 8), aunque /docs/panel-manifest no lo lista en la tabla de permisos.
4. **`agent.offer`.** `plataforma-deska/deska-paneles.md` §5 no da la firma. /docs/panel-sdk dice `{ text, files }` y no da límites. /docs/panel-mcp da 8.000 caracteres y 6 imágenes.
5. **`category` e `icon`.** `plataforma-deska/deska-paneles.md` §3 los marca como requeridos; /docs/panel-manifest los da como opcionales (`category` por defecto `other`).
