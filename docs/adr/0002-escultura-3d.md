---
adr: 0002
titulo: "Decisión: entorno de escultura 3D como panel de Deska"
fecha: 2026-12-10
estado: aceptada
relacionados: ["0001"]
---

# Decisión: entorno de escultura 3D como panel de Deska

Fecha: 2026-12-10. Base: `docs/investigacion/investigacion-escultura-3d.md` (INV), `docs/plataforma-deska/deska-paneles.md` (PAN), `docs/adr/0001-foros-vs-reels.md` (REELS), `docs/propuestas/propuestas-paneles-ecommerce.md` (PROP). Restricciones releídas hoy con WebFetch en: SBX = https://deska.dev/docs/panel-sandbox, MCP = https://deska.dev/docs/panel-mcp, MAN = https://deska.dev/docs/panel-manifest, SDK = https://deska.dev/docs/panel-sdk.

## 1. Veredicto

**No como escultor completo dentro del panel; sí como visor 3D ligero en el panel, con Blender del lado del agente.**

1. **No hay wasm y el agente no puede pasar una malla al panel.** "WebAssembly is not available yet", y el paquete rechaza archivos `wasm` [SBX, MAN]. Las acciones solo aceptan esquemas pequeños: strings de hasta 4.000 chars y arrays de hasta 100 elementos [PAN §9]. El agente puede devolver imágenes PNG/JPEG/WebP por ruta, pero no un GLB [MCP, REELS §1.2]. Una malla de escultura (cientos de miles de vértices) no tiene por dónde entrar al panel desde el agente.
2. **WebGL no está documentado.** La CSP es `default-src 'none'; script-src <package> 'unsafe-inline'` con `sandbox allow-scripts allow-forms` [SBX]. Ni SBX ni SDK mencionan WebGL, GPU ni rendimiento. En los navegadores, la CSP no controla WebGL y el sandbox sin `allow-same-origin` tampoco lo bloquea. Que la app de escritorio de Deska tenga la GPU activa **no está verificado**: es la primera prueba.
3. **El agente con Blender no puede usar red, y Blender corre fuera de Deska.** Un paquete con `agent` no puede declarar `network`, `embeds`, `signedInEmbeds`, `account` ni `open-url`, tampoco en versiones posteriores [MCP]. El panel nunca llama una herramienta [MCP]. Blender lo usa la CLI del agente (Claude Code, Codex) en la máquina del usuario. El MCP de Blender de este entorno (`mcp__blender__*`) es un activo de desarrollo: el usuario final tendría que instalar Blender y el addon [INV].

**Lo que sí está verificado a favor:**
- three.js es JS puro (MIT) y se puede copiar al paquete como `.js`/`.mjs` [INV, SBX]. Pesa ~1-2 MB, dentro del límite de 20 MB de código [MAN].
- El panel puede mostrar `blob:` (imágenes y medios) [SDK] y leer un archivo que el usuario abre con un file handler (SDK 6, `deska.file.read()` devuelve un `Blob`) [SDK].
- Puede exportar con `deska.files.save` (32 MB por archivo) [SDK].
- **three.js sin wasm:** `GLTFLoader.parse(arrayBuffer)`, `STLLoader`, `OrbitControls`, `GLTFExporter` y `STLExporter` no usan wasm. `DRACOLoader`, `KTX2Loader` y el decodificador meshopt sí usan wasm: hay que evitar GLB comprimidos con Draco o meshopt. (Esto viene del código de three.js, no está probado en Deska).
- Desde SDK 6 hay blob workers "for parsing bundled code" [SBX]. Que un worker sirva para calcular mallas no está verificado.

## 2. Alternativas

Datos comunes: `permissions: ["agent","notify"]` (+ `clipboard-write` si aplica), `sdk` 8, sin `network`, todas las acciones `write` (Dex solo usa `write`) [MCP]. Si un archivo debe llegar del agente al panel, la única vía confirmada es una imagen por ruta. Un modelo 3D solo llega si el usuario lo abre: con file handler, con `<input type="file">` [SBX] o al reenviarlo con `deska.files.put` dentro del panel.

### A. Maqueta: modelo por receta

- **Visor:** la escena se describe en JSON: primitivas (caja, cilindro, esfera, toro, extrusión de perfil), transformaciones, colores y operaciones simples. three.js la dibuja con orbit y la persona la ajusta con sliders (alto, grosor, color).
- **Agente con Blender:** escribe la receta a partir de un pedido en texto ("taza con asa", "maceta hexagonal de 12 cm"). Construye lo mismo en Blender con bpy para validarla (`look` para revisar, booleanas reales). Envía la receta con `set_recipe` (string ≤4.000 chars) y un render PNG.
- **`deska.files`:** entra la receta (JSON en `storage`). Sale `GLTFExporter` → `modelo.glb` y `STLExporter` → `modelo.stl` con `files.save`.
- **Bloqueo principal:** solo sirve para formas paramétricas o de pocas piezas. No es escultura orgánica, y las booleanas del panel se limitan a lo que entre en JS sin wasm.

### B. Pedestal: producto 3D y fotos para la tienda

- **Visor:** abre `producto.glb` (file handler `.glb`/`.gltf` o `<input type="file">`). Muestra orbit, fondo neutro y cambio de color o material por variante, y una galería de renders.
- **Agente con Blender:** obtiene el modelo con `generate_3d` desde la foto, con `import_asset` o modelado con bpy. Lo escala, lo apoya en el suelo y lo decima a ≤32 MB sin Draco. Renderiza 4-6 vistas (frente, 3/4, detalle) por variante de color y registra cada render con `add_render` (ruta del PNG, como en Recorte [REELS §3]).
- **`deska.files`:** entra el GLB que abre el usuario (≤32 MB para guardarlo con `put`). Salen los PNG de las vistas (`files.save`) y el GLB por variante.
- **Bloqueo principal:** el GLB no viaja solo del agente al panel. El usuario debe abrirlo, y Deska no confirma que el file handler actúe sobre archivos que escribió el agente. A esto se suman Blender instalado y el costo o créditos de `generate_3d`.

### C. Imprenta: figura lista para imprimir

- **Visor:** abre STL/GLB y muestra medidas reales, escala, una alerta simple de voladizos (normales en JS) y un antes/después en renders.
- **Agente con Blender:** recibe el encargo con `offer` ("reparar, cerrar y escalar a 8 cm"). Usa remesh, solidify, el 3D Print Toolbox o trimesh para la malla estanca y el volumen. Reporta con `set_report` (texto ≤4.000 chars) y un PNG.
- **`deska.files`:** entra el STL original. Sale el STL reparado, que el usuario abre de nuevo en el panel o recibe como ruta para copiar.
- **Bloqueo principal:** sin red no envía nada a la impresora ni a un servicio, y el resultado útil (STL) vive en disco, no en el panel. Además, el público objetivo es más técnico de lo que parece.

### D. Arcilla: mini escultor local, sin agente

- **Visor:** esfera de pocos miles de vértices, con pinceles de inflar, aplanar y suavizar en three.js y deshacer. Guarda al soltar el pincel (límite de 20 llamadas/s [PAN §6]).
- **Agente con Blender:** ninguno en el MVP. En una fase 2 puede añadir `agent` para "mejorar" la pieza: remesh y subdivisión en Blender, de vuelta como render.
- **`deska.files`:** entra nada o un GLB base. Sale el STL/GLB exportado.
- **Bloqueo principal:** depende por completo de WebGL (no verificado) y del hilo principal sin wasm. Sin agente pierde el criterio "los agentes hacen el trabajo" (25 puntos) [REELS §1.1]. Compite con SculptGL, que es gratis [INV].

## 3. Tabla de decisión

| Alternativa | Viabilidad en sandbox | Valor para no técnicos | Dependencia de Blender | Esfuerzo MVP | Encaje con ecommerce |
|---|---|---|---|---|---|
| Maqueta (receta) | **Alta**: todo por acción y JSON; WebGL pendiente, plan B con render PNG | Medio: objetos simples, imprimibles | Baja: sirve para validar; la receta se dibuja sin Blender | 1,5 d | Medio (personalizables simples) |
| **Pedestal** (producto 3D) | **Media-alta**: los renders PNG ya funcionan por la vía de imágenes; el GLB depende de que el usuario lo abra | **Alto**: fotos de producto por variante sin estudio | Alta: Blender y addon en la máquina del usuario | 2 d | **Alto**: sigue a Vitrina y resuelve el dolor de fotos de Estudio [PROP §3] |
| Imprenta (impresión) | Media: STL ida y vuelta manual | Medio-bajo: nicho técnico | Alta | 2 d | Bajo |
| Arcilla (escultor local) | Baja-media: todo depende de WebGL, sin wasm ni agente | Bajo: juguete | Ninguna | 2-3 d | Nulo |

## 4. Recomendación

**Llevar Pedestal a la comparación final con Recorte (reels) y Vitrina.**

1. **Resultado terminado y visible sin depender de WebGL.** El entregable mínimo son renders PNG por variante. Viajan por la misma vía de imágenes que Recorte ya necesita probar [REELS §5.2], así que esa prueba sirve para los dos. El visor 3D es una mejora que se activa solo si pasa la prueba de WebGL.
2. **Encaje con ecommerce.** Resuelve el dolor de "malas fotos" con fuente [PROP §3, S6b] y complementa a Vitrina (`goesWith: ["vitrina"]`): Pedestal hace las imágenes y Vitrina escribe la ficha.
3. **Usa el activo que ya existe.** El MCP de Blender (`generate_3d`, `look`, `execute_blender_code`) está activo en esta máquina para la demo [INV].

**Su punto débil frente a Recorte y Vitrina:** pide la mayor instalación al usuario (Blender y addon MCP, quizá créditos de `generate_3d`). Vitrina no pide nada y Recorte pide `ffmpeg` y whisper.

**"Entorno de desarrollo": cuál de las dos cosas es**

- **Entorno para construir paneles 3D (herramienta de desarrollo).** Es lo que existe en esta máquina: Blender con su MCP, la carpeta del panel con three.js copiado, `npm run preview` y la carpeta cargada en Deska [PAN §2]. No es un panel ni se publica. Sirve para crear y probar paneles como Pedestal y para producir modelos o capturas de la demo.
- **Panel final de escultura para el usuario de Deska.** Por el veredicto, un escultor completo no es viable. Lo viable es Pedestal (o Maqueta), donde la persona describe y el agente modela en Blender.

**Versión viable propuesta:** una **plantilla "panel 3D"** dentro del repo. Incluye three.js sin Draco ni meshopt, `GLTFLoader.parse` sobre un `Blob`, un file handler `.glb/.stl`, una acción `add_render` y el exportador GLB/STL. Pedestal es el primer panel construido sobre ella. Así, el "entorno" es la plantilla con Blender MCP para quien desarrolla, y lo que se entrega al jurado es Pedestal.

**Primera prueba (30 min):** crear un panel con `<canvas>` y `getContext('webgl2')`, cargarlo como carpeta en Deska (no en localhost [PAN §2]) y comprobar que gira un cubo de three.js. Si falla, Pedestal sigue con solo renders y se descartan Arcilla y el visor.

## 5. Preguntas abiertas

1. ¿La app de escritorio de Deska expone WebGL dentro del marco del panel? (No documentado en SBX ni SDK.)
2. ¿Un panel con `agent` puede declarar también `contributes.files.handlers` para `.glb`, y lo dispara un archivo que escribió el agente? MCP no lo lista como incompatible, pero no está probado, y SDK dice que "native viewers and binaries are reserved".
