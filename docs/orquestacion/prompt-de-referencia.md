# Prompt de orquestación: referencia

Estado: 2026-12-11. Versión 1. Fuente: diapositivas 18 a 20 de la charla de Pasho (Deskathon) y su prompt de uso diario.

Este documento guarda el prompt de referencia del autor. **No reemplaza** la tabla de modelos del proyecto (`README.md`, secciones 6 y 8) hasta que el equipo decida. Cuando se pida mejorar el prompt, se parte de esta versión y se agrega una entrada en "Historial de versiones".

## 1. Los cuatro pasos

![Cuatro pasos: grill me sobre tu idea, documentos y ADRs, prompt de orquestación, pruébalo tú](imagenes/slide-cuatro-pasos.png)

*Fuente: `imagenes/slide-cuatro-pasos.png`.*

1. **Grill Me sobre tu idea.** Se somete la idea a preguntas hasta fijar decisiones (en este proyecto, el skill `grilling`).
2. **Documentos y ADRs.** Cada decisión queda escrita para que un agente la pueda leer después.
3. **El prompt de orquestación.** Se le pide a un agente que convierta esos documentos en un flujo de planes y ejecución.
4. **Pruébalo tú.**

## 2. Qué guarda un ADR

![Ejemplo de ADR: contexto, decisión, descartado y por qué](imagenes/slide-19-adr.png)

*Fuente: `imagenes/slide-19-adr.png`.* El ejemplo usa `adr/0004-pagos-con-stripe.md` con cuatro campos: **Contexto**, **Decisión**, **Descartado** y **Por qué**. El punto del autor: si después se pide otra función de pagos, el agente no propone cambiar de proveedor.

Nuestros ADR (`docs/adr/`) usan más campos (front matter, alternativas, consecuencias). Son un superconjunto; el campo **Descartado** equivale a la columna "Alternativa descartada" de nuestras tablas.

## 3. El prompt, tal como lo usa el autor

![Prompt de orquestación del autor](imagenes/slide-20-prompt-orquestacion.png)

*Fuente: `imagenes/slide-20-prompt-orquestacion.png`.* Texto transcrito de la diapositiva:

> A partir de la documentación que se construyó, haz una lógica de orquestación para que siempre hagamos un plan antes de implementar.
> 1. El plan hazlo con Opus 5.5 en muy alto.
> 2. Para implementar, usa Codex con Terra 6.1.
> 3. Para verificar, usa Opus 5.5 en muy alto.
> 4. Si algo queda pendiente en la verificación, inicia el proceso de nuevo, una y otra vez, hasta que todo quede resuelto.
> 5. Antes de correr cada tarea, revisa qué cuenta tiene más tokens disponibles y córrela con esa. Puedes usar todos los harness de la plataforma.

## 4. Cada línea es un rol

![Cada línea del prompt corresponde a un rol](imagenes/slide-cada-linea-un-rol.png)

*Fuente: `imagenes/slide-cada-linea-un-rol.png`.*

| Línea | Rol | Modelo según el autor |
|---|---|---|
| (conversación) | Orquestador | Fable |
| 1 | Planificadores | Opus 5.5, esfuerzo muy alto |
| 2 | Ejecutores | Codex con Terra 6.1 |
| 3 | Validador | Opus 5.5, esfuerzo muy alto |
| 4 | Loop | Repetir hasta que no quede nada pendiente |
| 5 | Selección de cuenta | La cuenta con más tokens disponibles |

## 5. Comparación con la tabla del proyecto

| Rol | Autor (este documento) | Proyecto (`README.md`, sección 6) |
|---|---|---|
| Orquestador | Fable | Opus, `xhigh` |
| Planificador | Opus 5.5, muy alto | Opus, `medium` |
| Ejecutor | Codex, Terra 6.1 | Haiku, Sonnet y `opencode/deepseek-v4.1-flash-free` |
| Validador | Opus 5.5, muy alto | Opus, `high` |

Diferencias que conviene decidir antes de adoptar el prompt del autor:
- **"Terra 6.1" no aparece** en la lista de modelos de Codex de esta máquina (`codex debug models`). Solo hay `gpt-5.6-terra`, oculto. Hay que confirmar el nombre exacto.
- **Fable** aparece en la lista de opencode como `claude-fable-5-2`. Confirmar que es el que el autor quiere para el orquestador.
- **Línea 5** (elegir la cuenta con más tokens) no está en nuestra documentación. Requiere saber cómo se consultan los tokens por cuenta; no está verificado.
- **Verificación con el mismo modelo que planifica:** el prompt usa Opus 5.5 para planificar y para validar. Nuestra regla pide que el validador no sea el mismo modelo que escribió el código, cuando sea posible.

## 6. Historial de versiones

- **v1 (2026-12-11):** prompt tal como lo presentó el autor, con la tabla de roles de la sección 4.
