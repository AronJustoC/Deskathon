# Investigación: escultura 3D como panel de Deska

Fecha: 2026-12-10. Base: `docs/plataforma-deska/deska-paneles.md` (PAN) y `docs/propuestas/propuestas-paneles-ecommerce.md` (ECO).

## Resumen

1. Viable en parte: un **visor/mini-escultor** en WebGL con three.js empaquetado dentro del panel (MIT, sin wasm) cabe en el sandbox; que WebGL esté habilitado en el marco aislado **no está verificado** y es la primera prueba a hacer.
2. La escultura pesada no va en el panel: la hace el agente con Blender (bpy). Hay un MCP de Blender activo en este entorno (`mcp__blender__execute_blender_code`, `look`, `get_scene_info`): activo real para prototipar.
3. El panel y el agente no comparten red ni archivos grandes: el modelo viaja como GLB pequeño (≤32 MB por archivo en `deska.files`) y el agente solo recibe acciones `write` con parámetros (esquemas ≤4.000 chars).
4. Mejor encaje comercial: figuras para impresión 3D, productos para ecommerce (ver ECO) y avatares; un editor completo tipo SculptGL dentro del panel es el caso de menor retorno.
5. Recomendación: empezar por un visor GLB con orbit y exportador STL/GLB, y sumar escultura simple (brush de desplazamiento) solo si la prueba de WebGL y de rendimiento pasa.

## Librerías y herramientas

| Nombre | URL | Estrellas / licencia | Wasm / CDN | Rol en el panel |
|---|---|---|---|---|
| three.js (+ OrbitControls, GLTFExporter, STLExporter, OBJExporter en `examples/jsm`) | https://github.com/mrdoob/three.js | 120.835 / MIT (gh) | Sin wasm; empaquetar en la carpeta (CDN prohibido). Los exporters existen en el repo (gh) | Visor, cámara, exportar GLB/STL |
| SculptGL | https://github.com/stephomi/sculptgl | 1.508 / MIT (gh); descripción: "DEVELOPMENT STOPPED" | JS/WebGL propio; wasm no verificado; usa UI pesada | Referencia de brushes; fork posible, mantenimiento nulo |
| Babylon.js | https://github.com/BabylonJS/Babylon.js | 26.619 / Apache-2.0 (gh) | wasm opcional (físicas, no verificado); empaquetar | Alternativa a three.js, más pesada |
| PlayCanvas engine | https://github.com/playcanvas/engine | 17.463 / MIT (gh) | wasm opcional (no verificado) | Alternativa; orientada a juegos |
| model-viewer | https://github.com/google/model-viewer | 8.389 / Apache-2.0 (gh) | Web component sobre three.js; CDN por defecto, hay que empaquetar | Visor GLB listo para galería/configurador |
| trimesh | https://github.com/mikedh/trimesh | 3.751 / MIT (gh) | Python, lado agente | Validar mallas (estanca, volumen) para impresión |
| Clayground | https://discourse.threejs.org/t/clayground-a-browser-clay-studio-for-making-little-characters/95705 | no verificado | three.js; exporta GLB/OBJ/STL (según la búsqueda) | Referencia de "clay studio" mínimo en navegador |
| Blender + bpy (sculpt mode) | https://github.com/blender/blender | 23.344 en el espejo de GitHub; licencia GPL (SPDX no resuelto por gh) | Corre en la máquina del usuario, no en el panel | Motor 3D del agente: remesh, multires, boolean, export |
| MCP de Blender (`mcp__blender__*`) | herramienta local de este entorno | n/a | Ejecuta bpy en una Blender viva; `look` devuelve capturas; hay `generate_3d`, `search_assets`, `import_asset` | Activo real para prototipo; no disponible para el usuario final de Deska salvo que lo instale |
| Spline, Vectary, 3DTin | https://spline.design, https://www.vectary.com | no verificado. Vectary Pro 29 USD/mes (de una reseña, no verificado) | SaaS; no embebible (`embeds` incompatible con `agent`) | Solo competencia/inspiración |
| Otros MCP de Blender en GitHub | https://github.com/EL4CTEO/rust-blender-mcp (1.210, Apache-2.0); https://github.com/DMontgomery40/bambu-printer-mcp (432, GPL-2.0) | gh | Lado agente | El segundo apunta a impresión 3D Bambu: idea para panel de impresión |

## Ideas de panel

| Nombre tentativo | Problema | Qué hace el visor | Qué hace el agente | Restricción principal |
|---|---|---|---|---|
| Taller 3D (modifica por texto) | No técnico quiere cambiar un modelo sin aprender Blender | Muestra GLB, orbit, botones "más grande/más fino" | Recibe acción `write` (`apply_edit` con texto corto) y corre bpy; deja un GLB nuevo | Archivo grande no pasa por la acción; hay que entregarlo por `files` o ruta local (por definir) |
| Figura imprimible | Quiere imprimir una figura y no sabe si saldrá bien | Visor con medidas, escala y color por voladizos (cálculo simple en JS) | Repara malla, hace estanca y adelgaza con Blender/trimesh; reporta | Sin red: no puede enviar a la impresora ni a un servicio |
| Galería de modelos | Los modelos del usuario están dispersos | Rejilla de miniaturas GLB en `deska.storage`/`files` | Registra y etiqueta modelos (`register_model`) | 32 MB por archivo y 256 MB por paquete; muchas miniaturas WebGL a la vez cuestan rendimiento |
| Exportador STL/GLB | Necesita formato correcto para impresión o juego | Botón que ejecuta STLExporter/GLTFExporter y `files.save` | Opcional: optimiza polígonos antes | `files.save` solo desde un clic; descarga directa no existe |
| Configurador de producto 3D | Tienda quiere mostrar variantes (color, tamaño) | Visor con materiales cambiables | Genera variantes y renders; conecta con Vitrina de ECO | Sin `network`: no se publica en tienda; solo exporta |
| Avatar rápido | Streamer/juego quiere avatar | Visor con sliders de forma | Modela base con bpy y exporta GLB/VRM (VRM no verificado) | La calidad la define el agente, no la UI |
| Mini-escultor | Jugar con arcilla digital sin instalar | Brush de desplazamiento sobre esfera en three.js | Ninguno (puede ser sin permiso `agent`) | Rendimiento sin workers ni wasm; límite de 20 llamadas/s al SDK |

## Restricciones de Deska y cómo se resuelven

| Restricción (fuente) | Efecto | Solución propuesta |
|---|---|---|
| Sin CDN ni scripts remotos, sin wasm (PAN §7) | three.js no se carga desde unpkg | Copiar `three.module.js` y exporters a la carpeta (límite 20 MB de código); usar solo la parte JS pura |
| Canvas WebGL en sandbox `allow-scripts allow-forms` (PAN §1) | Soporte de WebGL no documentado | **Prueba obligatoria** con `npm run preview` y con la carpeta cargada; plan B: render por CPU en canvas 2D (lento) o imágenes renderizadas por el agente |
| `agent` incompatible con `network` (PAN §9) | El panel no baja assets ni sube modelos | Todo entra por `files`/storage y por `agent.offer`; el agente usa sus herramientas fuera del panel |
| Esquemas de acción pequeños (PAN §9) | No se pasa una malla por una acción | Acciones con parámetros (texto, escala, material); el modelo viaja como archivo |
| 32 MB por archivo, 256 MB por paquete (PAN §5) | Mallas de escultura pesan más | GLB decimado para visor; el original queda en disco del agente |
| Descargas prohibidas (PAN §7) | No se baja el STL | `deska.files.save(nombre)` desde un clic |
| Límite 20 llamadas/s (PAN §6) | Escultura en vivo no puede reportar cada trazo | Guardar al soltar el brush, no por movimiento |
| Dex solo usa acciones `write` (PAN §9, ECO) | `read_model` útil solo en tareas | Diseñar con `write` primero |
| Sin workers (REPO en PAN §7) | Cálculo en el hilo principal | Mallas de pocos miles de vértices en el panel; lo pesado, en Blender |

## Casos de uso para no técnicos

- Impresión 3D: figuras, llaveros, repuestos; el agente repara y valida con Blender.
- Juegos: modelos y props exportados a GLB.
- Avatares: base modelada por texto y ajustada con sliders.
- Ecommerce: producto en 3D para la ficha (conecta con Vitrina y Estudio de ECO); valor frente a fotos no verificado.
- Prototipos de producto: forma rápida antes de fabricar.

## Fuentes

- docs/plataforma-deska/deska-paneles.md y docs/propuestas/propuestas-paneles-ecommerce.md (locales).
- https://github.com/mrdoob/three.js (gh: estrellas, MIT, carpeta exporters leída por API)
- https://github.com/stephomi/sculptgl (gh)
- https://github.com/BabylonJS/Babylon.js, https://github.com/playcanvas/engine, https://github.com/google/model-viewer, https://github.com/mikedh/trimesh, https://github.com/blender/blender (gh)
- https://github.com/EL4CTEO/rust-blender-mcp, https://github.com/DMontgomery40/bambu-printer-mcp (gh, búsqueda)
- https://discourse.threejs.org/t/clayground-a-browser-clay-studio-for-making-little-characters/95705 (solo resumen de búsqueda)
- https://tech.yahoo.com/apps/articles/best-browser-3d-modelling-apps-160000858.html (solo resumen; precio de Vectary no verificado)
- https://www.creativebloq.com/3d/3d-software/the-best-web-browser-3d-modelling-apps-3d-sketch-online-and-more-for-free (no leído)

No verificado: soporte de WebGL en el sandbox, wasm en Babylon/PlayCanvas/SculptGL, licencia exacta de Blender vía gh, precios de Vectary/Spline, 3DTin y Clay Studio (la búsqueda no los cubrió), formatos VRM, valor de ventas del 3D en ecommerce.
