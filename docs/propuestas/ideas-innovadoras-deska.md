# Ideas de producto para Deskathon integrables en Deska

12 ideas: 1-6 de la primera pasada, 7-12 añadidas el mismo día (comida, empleo, cobranza, salud, hogar, documentos). Versión para renderizar: `propuestas/ideas-innovadoras-deska.json`.

Fecha: 2026-12-10. Revisor de producto. Base local (no se consultó la web en esta pasada):
INF = `reglas-concurso/informacion-elemental.md`, PAN = `plataforma-deska/deska-paneles.md`, TUT = `plataforma-deska/tutorial-primer-panel.md`, CARGA = `plataforma-deska/cargar-panel-guia.md`, ANA = `plataforma-deska/analisis-paneles-ejemplo.md`, PIL = `reglas-concurso/pilar-agentes-para-todos.md`, KPI = `propuestas/kpis-producto-end-to-end.md`, ARQ = `adr/0003-arquitectura-web-backend.md`, REELS = `adr/0001-foros-vs-reels.md`, ENC = `propuestas/producto-agentes-no-tecnicos.md`, PROP = `propuestas/propuestas-paneles-ecommerce.md`.

Etiquetas: **[V]** verificado en los docs locales (con su fuente). **[NV]** no verificado en Deska 2.11.0. **[S]** supuesto nuestro, sin API documentada.

Estas ideas no repiten Recorte, Vitrina ni Encargos (ya analizadas en PIL, PROP y ENC). Sirven para compararlas con ellas antes de cerrar la decisión.

---

## 0. Base común a todas las ideas

Todas usan el mismo patrón de integración, para no repetirlo en cada ficha.

**Restricciones que se respetan [V]:**
- Panel con `agent`: sin `network`, `embeds`, `signedInEmbeds`, `account` ni `open-url`, y nunca podrán añadirse en ese `id` [PAN §9, ENC Revisión 27]. Todo dato externo lo consigue el agente con sus herramientas.
- `deska.agent.offer({ text, files })`: texto ≤8.000 caracteres y ≤6 imágenes. El panel no envía solo: la persona pulsa "Send to task" y confirma el destino (mínimo 3 clics) [ENC §2, Revisión 12-13].
- Acciones: hasta 16; `kind` `read` (con `output`) o `write` (responde `{ ok, revision?, error? }`); strings con `maxLength` 1-4.000, arrays con `maxItems` 1-100, 32 propiedades, 4 niveles, sin `$ref`/`oneOf`/`pattern`/`minLength` [PAN §3, §9].
- `deska.on('agent.action')` registrado antes de `ready()`; `deska.agent.respond` en ≤30 s, una sola vez [PAN §9, ENC Revisión 14].
- Dex solo usa acciones `write`; las `read` pausan la tarea supervisada para aprobación [ENC gap 4]. Por eso todas las ideas usan solo `write`, salvo que se diga lo contrario.
- Historial de acciones: últimas 20, se borra al reiniciar. El estado real vive en `deska.storage` [ENC gap 6].
- Límites: 20 llamadas/s (ráfaga 40), args ≤64 KB por llamada, `notify` 1 cada 10 s, `files` 32 MB por archivo, `files.save` desde un clic [PAN §5-6, ENC Revisión 30].
- Sin wasm, CDN, `localStorage`, popups, cámara ni micrófono [PAN §1, §7]. El trabajo pesado (ffmpeg, OCR, TTS) lo hace el agente en la computadora de la persona [REELS §1].

**Manifiesto base:** `sdk` 8 (por `agent.summary`) [ENC contradicción 1], `permissions: ["agent","notify","clipboard-write"]`, `network` vacío, `contributes.extras` con `sizes` para mostrar progreso con `extras.set({state, progress})` [V, ENC Revisión 19].

**KPIs base (mismo método que KPI §3-4):** eventos en `deska.storage` con clave `metricas`, ISO 8601 UTC. El agente escribe eventos de proceso con acciones `write`; la persona escribe los de decisión con un clic. Vista "Métricas" dentro del panel. Cada idea añade 1-2 KPIs propios.
- K1 tiempo a primer resultado, K2 tiempo total, K3 tasa de éxito, K4 tasa de aceptación sin editar.

**Supuestos comunes que hay que probar el jueves (bloquean a varias ideas):**
1. **[NV]** Que `<input type="file">` dentro del panel alimente `offer.files`. Afecta a las ideas 1 y 4 (PROP pregunta 1).
2. **[NV]** Que una acción `write` entregue una imagen al panel por ruta (el agente da una ruta dentro de la carpeta de la tarea). La doc lo describe, pero no está probado en `write` [REELS §5 riesgo 2]. Afecta a 2, 3 y 4.
3. **[NV]** Que el agente lea archivos de la persona dentro de la carpeta de trabajo de la tarea. Fuera de esa carpeta, depende de su CLI [REELS §3].
4. **[NV]** Límite real de `deska.storage` en 2.11.0: TUT dice 256 KB por valor; PAN dice 32 MB con sdk 7+ (5 MB en prueba) [TUT discrepancias, ENC Revisión 16].
5. **[NV]** Que el jurado pueda instalar un panel cargado desde carpeta sin publicarlo [ENC pregunta 3].
6. **[NV]** IA disponible: Deska Harness con tokens o CLI ya autenticada (Claude Code) [ENC gap 2].

---

## 1. Cuentas Claras: el agente que encuentra y corta tus gastos hormiga

**Promesa:** dale tu estado de cuenta y recibe tu presupuesto del mes y las cartas de baja de las suscripciones que no usas, listas para enviar.

**Usuario objetivo:** Persona asalariada o familia que paga varias suscripciones y no sabe en qué se le va el dinero; no usa hojas de cálculo.

**Flujo (3 pasos):**
1. La persona deja el CSV o PDF de su banco en la carpeta de la tarea y escribe en el panel su ingreso mensual y una meta ("ahorrar 100 USD").
2. Pulsa "Revisar mis cuentas" → "Send to task" → confirma.
3. Recibe en el panel: gastos por categoría, lista de cargos recurrentes con el ahorro de cada uno, y por cada suscripción marcada una carta o mensaje de baja copiable. Exporta todo en `.md` y el presupuesto en `.csv`.

**Agentes:**
- **Lector:** abre el CSV/PDF con sus herramientas, normaliza fechas, montos y comercios.
- **Clasificador:** asigna categoría a cada movimiento y detecta cargos recurrentes (mismo comercio y monto en varios meses). Decide qué es suscripción.
- **Asesor:** arma el presupuesto según la meta y elige qué recortar primero (ordena por ahorro).
- **Redactor:** escribe la carta de baja de cada suscripción que la persona marcó.

**Integración con Deska:**
- Acciones `write`: `set_status {step, progress, message}`, `add_movements {items[≤100]: fecha, comercio, monto, categoria}` (en lotes), `add_recurring {comercio, monto_mensual, ultima_fecha, motivo}`, `set_budget {categorias[], ahorro_estimado}`, `add_cancel_letter {comercio, canal, texto ≤4.000}`, `finish_job {ok, summary, error?}`.
- Panel: gráfico de barras en SVG propio (sin librerías), casillas "Cancelar esta", botón "Copiar carta" (`clipboard-write`), `files.save` para `.md` y `.csv`.
- Segunda pasada: al marcar suscripciones, el panel hace otro `offer` solo con las marcadas (así el Redactor no trabaja de más).
- +3 del extra: otro agente (por ejemplo, un plan de Dex mensual) puede llamar a `add_movements` y `add_recurring` porque son `write` [ENC §4].

**KPI propio:** **ahorro mensual aceptado** = suma de `monto_mensual` de las suscripciones que la persona marca "Cancelar" (evento `recurring_accepted`). Más **precisión de categoría** = 1 − (movimientos recategorizados por la persona / movimientos totales).

**Riesgo principal:** datos bancarios sensibles. Si el agente usa un modelo en la nube, el estado de cuenta sale de la computadora. Además, el PDF de cada banco es distinto.

**Qué verificar primero:**
1. Que el agente lea un CSV real dentro de la carpeta de la tarea y envíe 300 movimientos en lotes de 100 sin pasar 64 KB por llamada [NV].
2. Redactar en README y en el panel qué datos salen hacia el modelo [S: política de privacidad del modelo elegido].
3. Demo con un CSV sintético, nunca con datos reales en el video.

**Por qué no es un chat:** la salida es un presupuesto y cartas listas, y el KPI es dinero, no texto.

**Viabilidad en 3 días:** **Alta.** Solo texto en acciones `write`; el único [NV] es que el agente lea el CSV de la carpeta de la tarea. Se puede demostrar con un CSV sintético.

---

## 2. Cápsula: de una idea a un episodio de podcast terminado

**Promesa:** escribe de qué quieres hablar y recibe un MP3 de 3 a 5 minutos con voz, música y notas del episodio.

**Usuario objetivo:** Emprendedor, docente o creador pequeño que quiere publicar audio sin saber grabar ni editar.

**Flujo (3 pasos):**
1. La persona escribe el tema, el tono (cercano, serio) y la duración.
2. Pulsa "Producir episodio" → "Send to task" → confirma.
3. Ve el guion, el estado de cada etapa y, al final, la ruta del MP3, la portada y las notas del episodio, que exporta en `.md`.

**Agentes:**
- **Guionista:** investiga con sus herramientas y escribe el guion por bloques. Decide estructura y gancho.
- **Locutor:** convierte el guion en voz con un TTS local [S: `piper` o la voz del sistema; ninguno está verificado en esta máquina].
- **Editor:** mezcla voz y música con `ffmpeg`, normaliza volumen y exporta el MP3 (`ffmpeg` ya está en el entorno [REELS §1]).
- **Redactor:** escribe título, descripción, capítulos con tiempos y genera una portada PNG.

**Integración con Deska:**
- Acciones `write`: `set_status`, `set_script {bloques[≤30]: titulo, texto ≤4.000}`, `set_episode {archivo, duracion_s, portada}` (portada como ruta de imagen [NV]), `set_show_notes {titulo, descripcion, capitulos[]}`, `finish_job`.
- Panel: guion visible con "Pedir otra versión de este bloque" (nuevo `offer` corto), Extras con la etapa actual, `notify` al terminar.
- Escuchar el MP3 dentro del panel: **[NV]**. El agente no puede enviar audio al panel; la persona tendría que elegirlo con `<input type="file">` (≤32 MB) [REELS §3]. MVP: ruta copiable más portada.

**KPI propio:** **bloques aceptados sin reescribir** (`block_accepted / bloques`) y **duración real vs pedida** (|duracion_s − pedida| / pedida).

**Riesgo principal:** la calidad de la voz TTS local puede sonar robótica y arruinar la demo; y el TTS es otra dependencia que la persona debe instalar.

**Qué verificar primero:**
1. Qué TTS hay en la máquina de la demo y cuánto tarda 4 minutos de audio [NV].
2. Que la portada llegue al panel por ruta en `set_episode` [NV, supuesto común 2].

**Por qué no es un chat:** se entrega un archivo de audio publicable, no un texto.

**Viabilidad en 3 días:** **Media.** El panel es simple, pero la demo depende de un TTS local y de `ffmpeg`. Plan B: entregar guion + MP3 sin música.

---

## 3. Álbum: tus fotos del viaje convertidas en un fotolibro listo para imprimir

**Promesa:** señala la carpeta de fotos del viaje y recibe un PDF de fotolibro con las mejores fotos ordenadas por día y con pies de foto.

**Usuario objetivo:** Familia o viajero con cientos de fotos en el celular que nunca llega a imprimir un álbum.

**Flujo (3 pasos):**
1. La persona copia sus fotos a la carpeta de la tarea y escribe el nombre del viaje y cuántas páginas quiere.
2. Pulsa "Armar álbum" → "Send to task" → confirma.
3. Ve las miniaturas elegidas por día, puede quitar alguna (otro `offer` corto) y recibe la ruta del PDF listo para imprimir más un texto para compartir.

**Agentes:**
- **Curador:** lee fechas EXIF, descarta borrosas y duplicadas, y elige las mejores por día. Decide qué entra.
- **Narrador:** escribe un pie por foto y una introducción por día.
- **Maquetador:** genera el PDF (HTML a PDF o una herramienta local [S: depende de qué haya instalado]) y una miniatura por página.

**Integración con Deska:**
- Acciones `write`: `set_status`, `add_page {numero, dia, fotos[≤6]: archivo, pie ≤300}`, `set_thumbnail {pagina, imagen}` (imagen por ruta [NV]), `finish_job {ok, pdf, paginas}`.
- Panel: tablero de páginas con miniaturas, "Quitar foto" y "Cambiar pie", Extras con el avance, `files.save` para el texto de compartir.
- Las fotos nunca pasan por `deska.files`: el agente las lee por ruta [V, REELS §1-3].

**KPI propio:** **fotos descartadas por la persona / fotos elegidas por el agente** (calidad del Curador) y **minutos ahorrados** contra una línea base medida armando el mismo álbum a mano (método KPI §2).

**Riesgo principal:** que las miniaturas no lleguen al panel. Sin imágenes, el panel es una lista de rutas y el valor visual se pierde (mismo riesgo que Estudio en PROP §3).

**Qué verificar primero:**
1. Imagen por ruta en una acción `write` [NV, supuesto común 2]. Si falla, descartar esta idea o mostrar solo el PDF final.
2. Herramienta para generar PDF disponible en la máquina [NV].

**Por qué no es un chat:** el resultado es un objeto físico listo para imprimir.

**Viabilidad en 3 días:** **Media.** Pasa a **baja** si falla la imagen por ruta en `write` (supuesto común 2) o no hay generador de PDF.

---

## 4. Trámite Listo: foto del papel, carpeta completa del trámite

**Promesa:** fotografía la carta, multa o cobro que no entiendes y recibe qué significa, qué te piden, la fecha límite y el escrito de respuesta o reclamo ya redactado.

**Usuario objetivo:** Adulto que recibe cartas de bancos, municipios o servicios y no entiende el lenguaje formal (incluye adultos mayores y sus hijos que les ayudan).

**Flujo (3 pasos):**
1. La persona elige hasta 6 fotos del documento en el panel y marca qué quiere ("reclamar", "pagar", "entender").
2. Pulsa "Resolver" → "Send to task" (las fotos van en `offer.files`) → confirma.
3. Recibe una ficha: resumen en lenguaje simple, monto, fecha límite, pasos numerados y el escrito de reclamo listo para copiar o exportar en `.md`.

**Agentes:**
- **Lector:** extrae del documento emisor, monto, fechas y número de referencia.
- **Verificador:** cruza montos y fechas, marca lo que no cuadra (cobro duplicado, plazo vencido) y busca el canal oficial de reclamo con sus herramientas.
- **Redactor:** escribe el reclamo o la respuesta con los datos extraídos.
- **Planificador:** arma la lista de pasos con fechas.

**Integración con Deska:**
- Acciones `write`: `set_status`, `set_summary {emisor, tipo, monto, fecha_limite, resumen ≤1.000}`, `add_flag {campo, problema, evidencia}`, `set_letter {destinatario, canal, texto ≤4.000}`, `add_steps {items[≤20]: paso, fecha}`, `finish_job`.
- Panel: ficha con la fecha límite destacada, botón "Copiar escrito", `files.save` del expediente en `.md`, `notify` al terminar.
- Recordatorios de la fecha límite: **[NV]**. Automations existe solo con Deska abierto y no se documenta que llegue al MCP del panel [ENC gap 7]. MVP sin recordatorios.

**KPI propio:** **campos corregidos por la persona** (precisión del Lector) y **trámites con escrito aceptado sin editar**.

**Riesgo principal:** que el agente invente datos legales o el canal de reclamo. Un error en un trámite tiene consecuencias reales para la persona.

**Qué verificar primero:**
1. `<input type="file">` → `offer.files` [NV, supuesto común 1]. Si falla, la persona copia la foto a la carpeta de la tarea y la idea pierde la mitad de su facilidad.
2. Mostrar la evidencia de cada dato (qué parte del documento lo dice) y un aviso visible de "revisa antes de enviar".

**Por qué no es un chat:** la persona no escribe ningún prompt; sube la foto y recibe un expediente.

**Viabilidad en 3 días:** **Media.** Pasa a **alta** si `<input type="file">` → `offer.files` funciona el primer día.

---

## 5. Relevo: varios agentes que se pasan el trabajo a la vista

**Promesa:** pide un encargo grande ("organiza la mudanza") y mira en un tablero cómo un agente investiga, otro presupuesta y otro redacta; al final recibes el plan con presupuesto y mensajes listos.

Es la versión "varios agentes que se coordinan" del pilar, con el traspaso visible como originalidad.

**Usuario objetivo:** Persona que organiza algo grande por primera vez (mudanza, cumpleaños, viaje familiar) sin tiempo para investigar.

**Flujo (3 pasos):**
1. La persona elige un encargo (mudanza, cumpleaños, viaje) y llena 5 campos.
2. Pulsa "Empezar" → "Send to task" → confirma. Al terminar cada etapa, el panel ofrece la siguiente con un botón "Pasar al siguiente" (un `offer` por etapa).
3. Recibe el plan final: cronograma, presupuesto por partida, tareas con responsable y mensajes para cotizar con proveedores. Exporta en `.md` y `.csv`.

**Agentes:**
- **Investigador:** busca opciones y precios con sus herramientas.
- **Presupuestador:** elige la combinación que cabe en el presupuesto y lo justifica.
- **Redactor:** escribe los mensajes para proveedores y la lista de tareas.
- **Crítico:** revisa el plan contra las restricciones de la persona y devuelve problemas.

**Integración con Deska (cómo se pasan el trabajo):**
- Un solo panel guarda el "expediente" en `deska.storage`. Cada agente escribe su parte con `write_stage {etapa, entregable ≤4.000, decisiones[≤20]}` y `set_status`.
- El traspaso lo hace el panel: al recibir `write_stage`, arma el `offer` de la etapa siguiente con el resumen anterior (≤8.000 caracteres) [V]. Cada traspaso requiere un clic de la persona [V, ENC gap 1].
- Alternativa sin clics intermedios: un plan de Dex de hasta 8 pasos con dependencias cuyo último paso escribe en el panel [V, ENC §4, Revisión 22]. **[NV]** que el plan pueda llamar a las acciones del panel en cada paso y no solo al final.
- Un panel no puede llamar acciones de otro panel; `deska.send` solo entre marcos del mismo paquete (panel y vista de Extras) [V, ENC Revisión 21, 24]. Por eso no se usan varios paneles.
- Fase 2: `rooms` para que la familia vea y marque las tareas (compatible con `agent`, pero toda versión con `rooms` pasa revisión) [V, ENC Revisión 18].

**KPI propio:** **traspasos completados sin reintento** (`stage_done / stage_started`) y **problemas que el Crítico encontró y se corrigieron** antes de entregar.

**Riesgo principal:** se parece a Encargos y puede verse como "un documento de ChatGPT" (PROP §5). Los clics de traspaso pueden cansar en el video.

**Qué verificar primero:**
1. Si 3-4 `offer` seguidos caben en un video de 2 minutos (cronometrar).
2. Si un plan de Dex escribe en el panel en cada paso [NV].

**Por qué no es un chat:** el producto es el tablero de traspasos con decisiones de cada agente, y la salida es un plan ejecutable.

**Viabilidad en 3 días:** **Media.** Técnicamente simple (solo texto), pero los clics por traspaso y el parecido con Encargos bajan su nota.

---

## 6. Clase Lista: tema de hoy, hoja de ejercicios y corrección

**Promesa:** escribe el tema y el grado, y recibe la hoja de ejercicios imprimible con su solucionario; después fotografía las respuestas y recibe la corrección.

**Usuario objetivo:** Padre, madre o maestro de primaria/secundaria que prepara práctica para un niño o un aula.

**Flujo (3 pasos):**
1. Un padre o maestro escribe tema, grado y número de ejercicios.
2. "Preparar hoja" → "Send to task" → confirma. Recibe la hoja y el solucionario en PDF (por ruta) y en `.md`.
3. Más tarde sube hasta 6 fotos de respuestas en "Corregir" y recibe nota, errores por ejercicio y 3 ejercicios de refuerzo.

**Agentes:**
- **Diseñador:** escribe ejercicios graduados por dificultad.
- **Verificador:** resuelve cada ejercicio por su cuenta y descarta los que no coinciden con el solucionario.
- **Corrector:** lee las fotos, puntúa y explica cada error.
- **Tutor:** elige los ejercicios de refuerzo según los errores.

**Integración con Deska:**
- Acciones `write`: `set_status`, `add_exercises {items[≤30]: enunciado, solucion, dificultad}`, `set_files {hoja, solucionario}`, `set_grade {nota, errores[≤30]}`, `add_practice {items[≤5]}`, `finish_job`.
- Fotos de respuestas por `offer.files` [NV, supuesto común 1].

**KPI propio:** **ejercicios descartados por el Verificador** (calidad visible) y **acuerdo entre la nota del agente y la del adulto** (el adulto confirma o corrige con un clic).

**Riesgo principal:** errores matemáticos del modelo. El Verificador lo mitiga, pero no lo garantiza. Mercado con muchos competidores (originalidad media).

**Qué verificar primero:** fotos por `offer.files` y lectura de escritura a mano con el modelo de la demo [NV].

**Viabilidad en 3 días:** **Media.** Hoja y solucionario son viables; la corrección por foto depende de `offer.files` y de leer escritura a mano.

---

## 7. Menú de la Semana: lo que hay en tu cocina convertido en menú y lista de compras

**Promesa:** escribe qué tienes en la refri, cuántos comen y tu presupuesto, y recibe el menú de 7 días, las recetas paso a paso y la lista de compras por pasillo con el costo estimado.

**Usuario objetivo:** madre, padre o persona que cocina para la casa con presupuesto ajustado y se cansa de decidir "qué cocino hoy".

**Flujo (3 pasos):**
1. La persona marca en el panel lo que tiene (lista con casillas y campo libre), cuántos comen, restricciones (sin gluten, diabetes) y presupuesto semanal.
2. Pulsa "Armar mi semana" → "Send to task" → confirma.
3. Recibe el calendario de 7 días con recetas, la lista de compras agrupada por pasillo con total estimado y lo que se aprovecha de lo que ya tenía. Exporta `.md` y copia la lista.

**Agentes:**
- **Despensero:** normaliza lo que hay, prioriza lo que vence antes y calcula porciones.
- **Chef:** arma el menú respetando restricciones y reutilizando ingredientes entre días (cocina una vez, come dos).
- **Comprador:** consolida la lista de compras, la agrupa por pasillo y estima el costo con precios que busca con sus herramientas o con una tabla local.
- **Revisor:** comprueba que el total cabe en el presupuesto y que ninguna receta viola una restricción; si no, devuelve el día al Chef.

**Integración con Deska:**
- Permisos: `agent`, `notify`, `clipboard-write`. Sin `network`.
- Acciones `write`: `set_status`, `set_day {dia, comidas[≤4]: nombre, ingredientes[≤20], pasos ≤2.000}`, `set_shopping_list {pasillos[≤20]: nombre, items[≤50]: producto, cantidad, precio_est}`, `set_reuse {items[≤50]: ingrediente, dias[]}`, `finish_job {ok, total_est, summary}`.
- Panel: calendario semanal, botón "Cambiar este plato" (nuevo `offer` corto solo con ese día), "Copiar lista" (`clipboard-write`), `files.save` del `.md`.
- +3 del extra: un plan de Dex semanal puede llamar a `set_day` para rehacer la semana.

**KPI propio:** **ingredientes aprovechados** = ingredientes de la despensa usados / ingredientes marcados; y **platos cambiados por la persona** (`dish_swapped / platos`). También costo estimado vs presupuesto.

**Riesgo principal:** precios inventados o desactualizados; sin `network` el panel no puede validarlos y depende del agente.

**Qué verificar primero:**
1. Que `set_shopping_list` con 20 pasillos quepa en 64 KB por llamada y en el esquema (4 niveles) [V por cálculo, probar].
2. Mostrar los precios como "estimados" y la fuente de cada uno.

**Por qué no es un chat:** la salida es un calendario y una lista de compras usable en el supermercado, no una conversación sobre recetas.

**Viabilidad en 3 días:** **Alta.** Solo texto de ida y vuelta, sin archivos ni herramientas locales.

---

## 8. Postula: tu CV adaptado a cada aviso, con carta y seguimiento

**Promesa:** pega tu CV y hasta 5 avisos de empleo y recibe un CV y una carta de presentación ajustados a cada aviso, más un tablero para seguir cada postulación.

**Usuario objetivo:** persona que busca trabajo (primer empleo, cambio de rubro o mayor de 40) y manda el mismo CV a todos lados.

**Flujo (3 pasos):**
1. La persona pega su CV (texto) y el texto de los avisos en el panel, o deja el CV en PDF en la carpeta de la tarea.
2. Pulsa "Preparar postulaciones" → "Send to task" → confirma.
3. Recibe, por aviso: porcentaje de coincidencia, brechas, CV ajustado, carta y respuestas a 3 preguntas probables de entrevista. Exporta cada CV en `.md` y mueve la tarjeta en el tablero (Por enviar → Enviado → Entrevista).

**Agentes:**
- **Analista:** extrae requisitos de cada aviso y los cruza con el CV; calcula coincidencia y brechas.
- **Redactor:** reescribe el CV resaltando la experiencia relevante, sin inventar nada que no esté en el original.
- **Auditor de veracidad:** compara el CV ajustado con el original y marca cualquier dato nuevo para que la persona lo confirme.
- **Entrenador:** escribe la carta y prepara respuestas de entrevista.

**Integración con Deska:**
- Permisos: `agent`, `notify`, `clipboard-write`.
- Acciones `write`: `set_status`, `add_application {empresa, puesto, coincidencia, brechas[≤20]}`, `set_cv {empresa, texto ≤4.000}` (en 2 llamadas si el CV es largo), `set_letter {empresa, texto ≤4.000}`, `add_flags {empresa, items[≤20]: frase, motivo}`, `add_interview {empresa, preguntas[≤5]: pregunta, respuesta}`, `finish_job`.
- Panel: tablero de 4 columnas guardado en `deska.storage`, "Copiar carta", `files.save` por CV.
- Los avisos los pega la persona: el panel no puede leer webs (sin `network`) [V].

**KPI propio:** **postulaciones enviadas** (tarjetas movidas a "Enviado") por sesión y **frases marcadas por el Auditor que la persona aceptó o borró** (veracidad).

**Riesgo principal:** que el agente "infle" el CV con experiencia falsa. El Auditor y la confirmación por frase lo mitigan.

**Qué verificar primero:**
1. Que un CV de 2 páginas quepa en `set_cv` partido en 2 llamadas de ≤4.000 caracteres [V por límites, probar].
2. Que el `offer` con 5 avisos pegados no pase 8.000 caracteres; si pasa, que el panel guarde los avisos en un archivo de la carpeta de la tarea [NV] o pida uno por uno.

**Por qué no es un chat:** la persona sale con 5 postulaciones listas para enviar y un tablero de seguimiento.

**Viabilidad en 3 días:** **Alta.** Solo texto; el único límite real son los 8.000 caracteres del `offer`.

---

## 9. Cobro Amable: el agente que cobra lo que te deben sin pelearte con nadie

**Promesa:** dale tu lista de clientes que te deben y recibe, para cada uno, el mensaje de cobro adecuado (recordatorio, aviso firme, acuerdo de pago) y un calendario de seguimiento.

**Usuario objetivo:** dueño de bodega, costurera, profesor particular o freelancer que fía o cobra después y pierde dinero por vergüenza de cobrar.

**Flujo (3 pasos):**
1. La persona pega o deja en la carpeta de la tarea una lista (CSV o texto): cliente, monto, fecha del fiado, cómo se le habla (tú/usted).
2. Pulsa "Cobrar" → "Send to task" → confirma.
3. Recibe la lista ordenada por prioridad, un mensaje listo por cliente (WhatsApp, SMS o correo) con el tono según la antigüedad, y propuestas de cuotas para montos grandes. Marca "Enviado" y "Pagó" con un clic.

**Agentes:**
- **Contador:** calcula antigüedad, total por cliente y prioriza (monto × días).
- **Negociador:** decide el tono y, si el monto es alto, propone un plan de cuotas.
- **Redactor:** escribe cada mensaje en el registro de la persona.
- **Seguimiento:** arma el calendario de cuándo volver a escribir si no hay respuesta.

**Integración con Deska:**
- Permisos: `agent`, `notify`, `clipboard-write`. **No** `open-url`: es incompatible con `agent` [V], así que no hay botón "abrir WhatsApp"; se copia el mensaje.
- Acciones `write`: `set_status`, `add_debtors {items[≤100]: cliente, monto, dias, prioridad}`, `set_message {cliente, canal, tono, texto ≤1.000}`, `set_plan {cliente, cuotas[≤12]: fecha, monto}`, `set_followup {items[≤100]: cliente, fecha, accion}`, `finish_job`.
- Panel: lista con "Copiar mensaje", "Enviado", "Pagó" y montos recuperados; `deska.storage` guarda el estado entre sesiones.
- +3 del extra: otro agente puede añadir deudores con `add_debtors` [V, `write`].

**KPI propio:** **monto marcado como cobrado / monto total adeudado** (evento `debt_paid`, ingresado por la persona) y **mensajes copiados sin editar**.

**Riesgo principal:** que el "Pagó" dependa de que la persona vuelva a abrir el panel; sin eso el KPI queda incompleto en una demo de 3 días.

**Qué verificar primero:**
1. Que `deska.storage` conserve la lista entre reinicios del panel [V en docs, probar en 2.11.0].
2. Demo con datos sintéticos; preparar un caso con un cobro "pagado" para mostrar el KPI.

**Por qué no es un chat:** entrega una cartera de cobranza priorizada y mensajes listos; la persona no escribe prompts.

**Viabilidad en 3 días:** **Alta.** Mismo patrón que Cuentas Claras, con menos datos sensibles.

---

## 10. Botiquín: los remedios de la abuela en un horario que se entiende

**Promesa:** escribe o fotografía las recetas y cajas de medicamentos y recibe un horario de tomas imprimible en letra grande, las posibles interacciones marcadas y la lista de preguntas para el médico.

**Usuario objetivo:** hijo o hija que cuida a un padre mayor que toma 5 o más medicamentos de distintos médicos.

**Flujo (3 pasos):**
1. La persona escribe cada medicamento (nombre, dosis, frecuencia) o elige hasta 6 fotos de recetas/cajas.
2. Pulsa "Ordenar medicamentos" → "Send to task" → confirma.
3. Recibe una tabla por hora del día (mañana, tarde, noche) con íconos, alertas de interacción o duplicidad con su fuente, y la lista de preguntas para la próxima consulta. Exporta el horario en `.md` para imprimir.

**Agentes:**
- **Lector:** extrae nombre, principio activo, dosis y frecuencia de texto o fotos.
- **Farmacéutico:** busca con sus herramientas interacciones y duplicados (mismo principio activo con dos marcas) y cita la fuente de cada alerta.
- **Organizador:** arma el horario respetando "con comida", "en ayunas" y separaciones entre tomas.
- **Redactor:** escribe las preguntas para el médico a partir de las alertas, nunca una orden de cambiar la dosis.

**Integración con Deska:**
- Permisos: `agent`, `notify`, `clipboard-write`.
- Acciones `write`: `set_status`, `set_meds {items[≤30]: nombre, principio, dosis, frecuencia, indicacion}`, `set_schedule {franjas[≤8]: hora, tomas[≤15]: med, dosis, nota}`, `add_alert {tipo, meds[], explicacion ≤1.000, fuente}`, `set_questions {items[≤15]}`, `finish_job`.
- Panel: horario en letra grande, casilla "Tomado" por toma del día (en `deska.storage`), aviso fijo "No cambies nada sin tu médico".
- Recordatorios con `notify` solo mientras el panel está abierto; Automations no está verificado [NV, ENC gap 7].

**KPI propio:** **alertas con fuente / alertas totales** (trazabilidad) y **tomas marcadas como hechas** por día (adherencia, medida en la app).

**Riesgo principal:** información médica incorrecta con consecuencias reales. Mitigación: todo como pregunta para el médico, con fuente, nunca como indicación.

**Qué verificar primero:**
1. Que el agente cite fuentes reales de interacciones (probar con 3 pares conocidos).
2. Fotos por `offer.files` [NV, supuesto común 1]; si falla, entrada solo por texto.

**Por qué no es un chat:** el resultado es un horario imprimible y un registro diario de tomas.

**Viabilidad en 3 días:** **Media.** La parte técnica es simple; el riesgo de contenido exige tiempo de revisión y un texto legal claro.

---

## 11. Casa en Orden: boletas y manuales convertidos en un plan de mantenimiento

**Promesa:** deja en una carpeta las boletas, garantías y manuales de tus electrodomésticos y recibe un inventario con fechas de garantía y un calendario de mantenimiento con instrucciones simples.

**Usuario objetivo:** persona que acaba de mudarse o compró varios equipos y nunca sabe si algo sigue en garantía ni cuándo cambiar un filtro.

**Flujo (3 pasos):**
1. La persona copia boletas (PDF o foto) y manuales a la carpeta de la tarea.
2. Pulsa "Ordenar mi casa" → "Send to task" → confirma.
3. Recibe un inventario (equipo, marca, fecha de compra, fin de garantía, dónde reclamar), el calendario anual de mantenimiento con los pasos de cada tarea y la lista de lo que vence pronto. Exporta `.md` y `.csv`.

**Agentes:**
- **Archivista:** lee cada archivo y extrae equipo, modelo, fecha y tienda.
- **Garantías:** calcula el fin de garantía (de la boleta o del manual) y anota cómo reclamar.
- **Técnico:** saca del manual las tareas de mantenimiento y su frecuencia, y las resume en 3 pasos.
- **Planificador:** reparte las tareas en un calendario para no acumularlas el mismo mes.

**Integración con Deska:**
- Permisos: `agent`, `notify`, `clipboard-write`.
- Acciones `write`: `set_status`, `add_items {items[≤100]: equipo, modelo, compra, garantia_hasta, archivo}`, `add_tasks {items[≤100]: equipo, tarea, frecuencia, pasos ≤600}`, `set_calendar {meses[≤12]: mes, tareas[≤30]}`, `finish_job`.
- Panel: inventario con semáforo de garantía, calendario por mes, "Hecho" por tarea, `files.save` de `.csv`.
- +3 del extra: otro agente puede llamar a `add_items` cuando la persona compre algo nuevo.

**KPI propio:** **archivos leídos con todos los campos / archivos totales** (precisión del Archivista, la persona corrige con un clic) y **tareas marcadas "Hecho"** en el mes.

**Riesgo principal:** boletas borrosas o en formatos raros; la lectura falla y el inventario queda incompleto.

**Qué verificar primero:**
1. Que el agente lea PDF e imágenes dentro de la carpeta de la tarea [NV, supuesto común 3].
2. Preparar 6 boletas y 2 manuales reales de prueba (sin datos personales en el video).

**Por qué no es un chat:** el resultado es un inventario y un calendario que se usan durante todo el año.

**Viabilidad en 3 días:** **Media.** Depende de la lectura de archivos de la carpeta; el panel es solo texto.

---

## 12. Cajón: tu carpeta de documentos desordenada, ordenada y con índice

**Promesa:** señala la carpeta "Descargas" o "Documentos" hecha un caos y recibe los archivos renombrados, agrupados en carpetas con sentido (DNI, banco, salud, estudios) y un índice para encontrar cualquier papel en segundos.

**Usuario objetivo:** cualquier persona con años de PDF y fotos de documentos sin nombre ("scan0001.pdf") que no encuentra su partida o su contrato cuando lo necesita.

**Flujo (3 pasos):**
1. La persona copia (no mueve) la carpeta desordenada dentro de la carpeta de la tarea y elige el estilo de nombres ("2024-03 Banco - Estado de cuenta").
2. Pulsa "Ordenar" → "Send to task" → confirma. El agente propone el plan; la persona lo revisa en el panel y pulsa "Aplicar" (segundo `offer`).
3. Recibe la carpeta ordenada, un índice buscable en el panel (qué es, de qué fecha, dónde quedó) y la lista de documentos vencidos o por vencer (DNI, pasaporte, seguros).

**Agentes:**
- **Lector:** abre cada archivo y decide qué documento es y de qué fecha.
- **Bibliotecario:** propone la estructura de carpetas y el nombre de cada archivo; detecta duplicados.
- **Ejecutor:** aplica el plan aprobado (copia con nombre nuevo, nunca borra) y escribe un archivo de deshacer.
- **Vigilante:** detecta documentos con fecha de vencimiento y los lista.

**Integración con Deska:**
- Permisos: `agent`, `notify`, `clipboard-write`.
- Acciones `write`: `set_status`, `add_plan {items[≤100]: origen, destino, tipo, fecha, duplicado_de?}` (en lotes), `set_applied {movidos, errores[≤100], archivo_deshacer}`, `add_expiring {items[≤50]: documento, vence, archivo}`, `finish_job`.
- Panel: tabla del plan con "Excluir" por fila, botón "Aplicar" que hace el segundo `offer` solo con las filas aprobadas, buscador sobre el índice guardado en `deska.storage`.
- Nada sale del agente hacia el panel salvo texto: el panel nunca toca los archivos [V, sandbox].

**KPI propio:** **filas del plan aprobadas sin cambios / filas propuestas** y **duplicados encontrados**; en la demo, **tiempo para encontrar un documento** antes (a mano, cronometrado) y después (buscador del panel).

**Riesgo principal:** pérdida de archivos si el agente mueve en vez de copiar. Mitigación: trabajar sobre una copia, nunca borrar, archivo de deshacer.

**Qué verificar primero:**
1. Que el agente pueda renombrar y crear carpetas dentro de la carpeta de la tarea [NV, supuesto común 3].
2. Que el plan de 300 archivos quepa en `deska.storage` (supuesto común 4) y en lotes de 100 por llamada.

**Por qué no es un chat:** el agente cambia el disco de la persona; el resultado se ve en el explorador de archivos.

**Viabilidad en 3 días:** **Alta.** Solo texto en el panel; el agente usa operaciones de archivo comunes. El único [NV] es el acceso a la carpeta.

---

## 13. Comparación y recomendación

Puntuación estimada por criterio de INF (subjetiva del revisor, para ordenar, no para presentar).

| Idea | Resultado terminado (30) | Agentes actúan (25) | Consumidor (20) | Originalidad (15) | Dependencias locales | Bloqueante principal |
|---|---|---|---|---|---|---|
| 1. Cuentas Claras | Alto: presupuesto y cartas | Alto: 4 agentes, lotes | Alto | Alta: KPI en dinero | Ninguna extra | Privacidad de datos bancarios |
| 2. Cápsula | Alto: MP3 | Alto | Alto | Media-alta | TTS + ffmpeg | Calidad del TTS |
| 3. Álbum | Alto: PDF | Medio-alto | Alto | Alta | Generador de PDF | Imagen por ruta en `write` |
| 4. Trámite Listo | Alto: expediente | Alto | Muy alto | Alta | Ninguna extra | `input file` → `offer.files`; exactitud legal |
| 5. Relevo | Medio: plan | Muy alto (visible) | Medio | Media | Ninguna extra | Clics por traspaso |
| 6. Clase Lista | Alto: hoja + corrección | Alto | Alto | Media | Generador de PDF | Errores del modelo |
| 7. Menú de la Semana | Alto: menú + lista de compras | Alto | Muy alto | Media | Ninguna extra | Precios estimados |
| 8. Postula | Alto: 5 postulaciones listas | Alto | Alto | Media | Ninguna extra | Veracidad del CV; 8.000 caracteres del `offer` |
| 9. Cobro Amable | Alto: cartera y mensajes | Alto | Alto | Alta | Ninguna extra | KPI depende de que la persona marque "Pagó" |
| 10. Botiquín | Alto: horario imprimible | Alto | Muy alto | Alta | Ninguna extra | Exactitud médica |
| 11. Casa en Orden | Alto: inventario + calendario | Alto | Alto | Alta | Ninguna extra | Lectura de boletas en la carpeta |
| 12. Cajón | Muy alto: carpeta ordenada | Muy alto (cambia archivos) | Muy alto | Alta | Ninguna extra | Acceso a la carpeta; no perder archivos |

**Viabilidad en 3 días:** alta = 1, 7, 8, 9, 12; media = 2, 3, 4, 5, 6, 10, 11; baja = ninguna (3 pasa a baja si falla la imagen por ruta).

**Recomendación del revisor:**
1. **Cuentas Claras** si se quiere el plan con menos riesgo técnico: no necesita imágenes de ida ni de vuelta, solo un archivo en la carpeta de la tarea y acciones `write` de texto (todo ya verificado salvo la lectura del archivo). Su KPI de "ahorro aceptado" se entiende en 5 segundos de video.
2. **Trámite Listo** si la prueba del jueves confirma `<input type="file">` → `offer.files`: es la de mayor impacto para alguien que no programa.
3. **Cajón** como alternativa fuerte a Cuentas Claras: el agente hace un trabajo visible en el disco (encaja con "que hagan el trabajo, no que respondan") y solo depende del supuesto común 3.
4. Las demás quedan como alternativas. Relevo puede ser el "modo de trabajo" visual de cualquiera de las dos (mostrar el traspaso entre agentes en el panel) en lugar de un producto aparte.

Comparación con lo ya decidido: Recorte (REELS) depende de `ffmpeg`, `whisper-cli` y de imágenes en `write`. Cuentas Claras tiene menos dependencias, pero un resultado menos vistoso en video. Decidirlo después de las pruebas del supuesto común 1 y 2.

## 14. Lo que no está verificado (resumen)

| # | Punto | Ideas afectadas |
|---|---|---|
| 1 | `<input type="file">` → `offer.files` | 4, 6, 10 (y Vitrina) |
| 2 | Imagen por ruta en una acción `write` | 2, 3 (y Recorte) |
| 3 | El agente lee archivos de la persona en la carpeta de la tarea | 1, 2, 3, 8 (CV en PDF), 9, 11, 12 (también escritura) |
| 4 | Límite real de `deska.storage` (256 KB vs 32 MB) | 1 (movimientos), 5 (expediente), 12 (índice) |
| 5 | Plan de Dex que escribe en el panel en cada paso | 5 |
| 6 | Automations que llamen al MCP del panel (recordatorios) | 4, 9, 10, 11 |
| 7 | Reproducir audio o PDF generado por el agente dentro del panel | 2, 3, 6 |
| 8 | Herramientas locales: TTS, generador de PDF | 2, 3, 6 |
| 9 | Jurado instala desde carpeta sin publicar | todas |
| 10 | Momento en que se piden `notify` y `clipboard-write` | todas |

Ninguna idea usa APIs fuera de las listadas en PAN §5 y ENC §3. Las herramientas del agente (OCR, TTS, PDF, búsqueda web) dependen de su CLI y no de Deska.
