# Propuestas: paneles de Deska para ecommerce no técnico

Base: `docs/investigacion/investigacion-ecommerce.md` (fuentes S1-S10, GH), `docs/plataforma-deska/deska-paneles.md` (PAN) y `docs/propuestas/producto-agentes-no-tecnicos.md` (ENC). Fecha: 2026-12-10.

## Restricciones que fijan el diseño

- Un panel con `agent` **no** puede declarar `network`, `embeds`, `signedInEmbeds`, `account` ni `open-url`, y una vez declarado `agent` en un id, ninguna versión posterior puede añadirlos [PAN §9, ENC Revisión 27]. Todo dato externo lo trae el agente con sus herramientas.
- Dex solo usa acciones `write`; las `read` las usan las tareas supervisadas y pausan para aprobación [ENC gap 4].
- El panel no envía trabajo solo: `deska.agent.offer({text, files})` (≤8.000 chars, ≤6 imágenes) y el usuario pulsa "Send to task" y confirma: mínimo 3 clics [ENC §2].
- Esquemas de acción: strings con `maxLength` ≤4.000, arrays `maxItems` ≤100 [PAN §9]. Una imagen no cabe en una acción `write`.
- Sin cámara, descargas directas, wasm, CDN ni `localStorage`; exportar con `deska.files.save` desde un clic [PAN §1, §7].
- Los creadores no cobran en la tienda de Deska [PAN §10]; el panel no puede cobrar.
- `sdk` 8 en todas las propuestas con `agent` (necesario para `agent.summary`) [ENC Revisión, contradicción 1].

---

## 1. Vitrina: foto y datos a ficha de producto

1. **Problema y usuario.** Emprendedora que vende ropa o artesanía por Instagram y no tiene catálogo ordenado. Escribir fichas le cuesta y solo 23% de las pymes tiene su catálogo legible por IA [S7b].
2. **Uso.** (a) Sube hasta 6 fotos y escribe nombre, precio y talla. (b) Pulsa "Crear fichas" y luego "Send to task". (c) El agente escribe título, descripción, atributos y variantes; ella exporta el catálogo en CSV.
3. **panel.json.** `permissions: ["agent","notify","clipboard-write"]`; `agent.actions`: `write_product` (write), `set_status` (write), `read_catalog` (read). Sin `network`, sin `embeds`. `goesWith: ["mostrador","bodega"]`. `contributes.extras` para progreso.
4. **Diferencia.** Shopify y Wix ya generan textos dentro de su suscripción [S1, S2]; Vitrina no exige tener tienda: el CSV sirve para cualquier plataforma y el catálogo queda en la computadora. El formato de importación de cada plataforma está **por verificar**.
5. **Sandbox.** Elegir fotos con `<input type="file">` está **por verificar** (la cámara está prohibida). No publica en la tienda: exporta el archivo y el usuario lo sube.
6. **Esfuerzo y riesgo.** 1,5 días (reutiliza la arquitectura de ENC §3). Riesgo: que el agente no reciba bien las imágenes del `offer` o devuelva atributos inventados.

## 2. Mostrador: kit de venta por WhatsApp

1. **Problema y usuario.** Vendedor de LATAM que vende por WhatsApp y responde a mano precios, envíos y formas de pago. WhatsApp es el canal real y el pago dentro del chat no está disponible en la mayoría de países [S9].
2. **Uso.** (a) Pega su lista de productos y políticas (envío, devoluciones). (b) Pide "Arma mi kit". (c) Recibe mensaje de catálogo, 10 respuestas frecuentes y plantilla de pedido, cada una con botón "Copiar".
3. **panel.json.** `permissions: ["agent","clipboard-write"]`; `agent.actions`: `write_reply` (write), `write_catalog_message` (write). Sin `network`. `goesWith: ["vitrina"]`.
4. **Diferencia.** Tiendanube + Chat Nube y Mercado Pago automatizan WhatsApp, pero dentro de su ecosistema [S9, S10]. Mostrador entrega textos listos para quien aún no tiene tienda ni bot.
5. **Sandbox.** No puede enviar mensajes ni crear links de pago. Solución: copiar al portapapeles; el usuario pega su link de Mercado Pago en un campo y el kit lo incluye. Un bot real (Evolution API) queda fuera: riesgo de términos de WhatsApp [GH].
6. **Esfuerzo y riesgo.** 1 día. Riesgo: valor percibido bajo ("es solo texto"); compite con pedirlo en un chat.

## 3. Estudio: fotos de producto presentables

1. **Problema y usuario.** Vendedor sin estudio fotográfico. Pierde en mediana 15 min por imagen y casi 6 de cada 10 dicen haber perdido ventas por malas fotos [S6b, encuesta de usuarios de Photoroom].
2. **Uso.** (a) Ofrece fotos al agente. (b) El agente quita el fondo con rembg en la computadora del usuario. (c) El panel muestra antes y después y guarda los archivos.
3. **panel.json.** `permissions: ["agent","notify"]`; `agent.actions`: `set_status` (write), `register_image` (write, con ruta o nombre de archivo). Sin `network`.
4. **Diferencia.** Photoroom cobra por imagen (0,02 USD por fondo, no verificado) [S6]; rembg es MIT y local [GH]. Aquí no hay cuenta ni pago por imagen.
5. **Sandbox.** El recorte no puede correr en el panel (sin wasm). Una imagen no cabe en una acción `write` (4.000 chars). Que el panel lea un archivo que escribió el agente está **por verificar**; si no se puede, el panel solo lista rutas y el valor visual desaparece.
6. **Esfuerzo y riesgo.** 2 días. Riesgo alto: el retorno de imágenes al panel no está confirmado y exige Python/rembg instalado.

## 4. Bodega: inventario y pedidos desde el chat

1. **Problema y usuario.** Negocio que anota pedidos en papel o en el propio WhatsApp. Inventario y envíos siguen siendo manuales aun con IA [S5].
2. **Uso.** (a) Pega una conversación de WhatsApp. (b) El agente extrae cliente, productos, cantidades y dirección. (c) El panel crea el pedido, descuenta stock y avisa si falta.
3. **panel.json.** `permissions: ["agent","notify"]`; `agent.actions`: `add_order` (write), `update_stock` (write), `read_stock` (read). Sin `network`. `goesWith: ["vitrina","mostrador"]`. Fase 2: `rooms` para que dos personas vean el mismo inventario [PAN §5].
4. **Diferencia.** Chat Nube consulta inventario solo si el negocio está en Tiendanube [S9]; Bodega funciona sin plataforma.
5. **Sandbox.** Datos en `deska.storage` local; el historial de acciones dura 20 entradas y se borra al reiniciar [ENC gap 6], así que el estado real debe vivir en `storage`. No sincroniza con tiendas externas.
6. **Esfuerzo y riesgo.** 1,5 días. Riesgo: extracción errónea de cantidades; necesita confirmación del usuario antes de descontar.

## 5. Arranque: del negocio descrito a la tienda lista para abrir

1. **Problema y usuario.** Persona que quiere empezar a vender y no sabe por dónde. El dueño promedio cumple 5 roles y quiere delegar marketing (21%) y redes (18%) [S7].
2. **Uso.** (a) Responde 6 preguntas (qué vende, a quién, dónde, cómo cobra). (b) "Send to task". (c) Recibe un tablero: nombre y tono, 5 fichas iniciales, políticas de envío y devolución, textos de redes y checklist de apertura.
3. **panel.json.** `permissions: ["agent","notify","clipboard-write"]`; `agent.actions`: `write_section`, `add_items`, `set_status`, `finish_plan` (write), `read_pending` (read). Es la plantilla de Encargos (ENC §3) especializada.
4. **Diferencia.** Shopify y Wix generan la tienda por prompt pero atan a su plan de pago [S1, S2]; Arranque entrega el plan completo y deja elegir plataforma.
5. **Sandbox.** No crea la tienda ni la cuenta de cobro. El checklist enlaza pasos que el usuario hace fuera; sin `open-url`, los enlaces se copian.
6. **Esfuerzo y riesgo.** 1,5 días. Riesgo: entregable genérico; el jurado podría verlo como "un documento de ChatGPT".

## 6. Caja: tablero de la tienda sin agente

1. **Problema y usuario.** Vendedor que ya tiene tienda y salta entre admin, pagos y mensajes.
2. **Uso.** (a) Configura la URL de su admin y de su panel de cobros. (b) Los ve incrustados en el lienzo de Deska. (c) Anota ventas del día en un resumen local.
3. **panel.json.** `permissions: ["open-url","notify"]`; `embeds` (sdk 2) y `signedInEmbeds` para el admin; `network` vacío salvo que una API tenga CORS abierto (Mercado Pago: **por verificar**). Sin `agent`, por incompatibilidad.
4. **Diferencia.** Única propuesta que muestra sitios externos; complementa a las demás vía `goesWith`. No aporta IA propia.
5. **Sandbox.** Los embeds con sesión tienen bugs conocidos y Google bloquea login en Deska < 2.10.0 [PAN §10]; todo panel con embeds pasa revisión [PAN §8].
6. **Esfuerzo y riesgo.** 1 día. Riesgo: no cumple "que los agentes hagan el trabajo" (25 puntos) [ENC §1].

---

## Tabla comparativa

| Propuesta | Esfuerzo | Impacto no técnico | Dependencia externa | Encaje con paneles |
|---|---|---|---|---|
| Vitrina | 1,5 d | Alto | Baja (CSV a cualquier tienda) | Alto: `agent` + `offer` con imágenes |
| Mostrador | 1 d | Medio | Baja (link de pago pegado) | Medio: solo texto |
| Estudio | 2 d | Alto | Media (rembg, Python) | Bajo: imagen no vuelve al panel |
| Bodega | 1,5 d | Medio | Ninguna | Alto: write/read y `storage` |
| Arranque | 1,5 d | Alto | Baja | Alto, pero genérico |
| Caja | 1 d | Bajo | Alta (sitios externos) | Medio: sin `agent` |

## Recomendación: Vitrina, con el kit de Mostrador como sección

1. **Resultado terminado y visible.** Foto de entrada y catálogo exportable de salida: cubre el criterio de resultado terminado (30) y el de agentes trabajando con acciones `write` (25) [ENC §1].
2. **Necesidad con fuente.** Fotos y catálogo legible son los dos dolores con datos [S6b, S7b], y no exige tener tienda, a diferencia de Shopify o Wix [S1, S2].
3. **Riesgo técnico acotado.** Reutiliza la arquitectura de Encargos, no depende de `network` ni de devolver imágenes, y añadir los textos de WhatsApp es una acción `write` más (`write_catalog_message`).

## Preguntas abiertas

1. ¿Un panel puede elegir archivos con `<input type="file">` para pasarlos a `agent.offer`? Si no, Vitrina pierde las fotos.
2. ¿Qué formato CSV exportamos primero (Tiendanube o Shopify)? Hay que leer su documentación de importación.
3. ¿La demo usa Deska Harness con tokens o un Claude Code ya autenticado? [ENC §7]
