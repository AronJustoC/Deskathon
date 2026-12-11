# Graph Report - Deskathon  (2026-12-11)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 179 nodes · 202 edges · 19 communities (12 shown, 7 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `68ac8cbb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Project Architecture ADRs
- System Integration and Interface
- Architectural Semantic Presets
- Python System Utilities
- Core Application Functions
- Database Indexing and Storage
- Project Documentation
- Plataforma Deska Documentation
- String Parsing and Regex
- Plataforma Deska
- re
- Cierre de registro (1:00 vs 6:00 p.m., por confirmar)
- Slide 10/18 'El reto: No queremos otro chat' (tachado). Pide un video, recibe el video editado; pide un viaje, recibe el viaje planeado; pide una tienda, recibe la tienda armada. 'Lo que importa: que funcione para alguien que no programa.' Deskathon, Pasho
- Slide 16/18 '¿Dudas?' (Ayuda): Discord #deskathon-preguntas (preguntas para el stream, Pasho responde al aire); Discord #deskathon-dudas (reglas, entrega, proyecto); En la sede: pregúntale al staff; QR a deskathon.deska.dev/en-vivo
- Slide 17/18 'Lo que sigue hoy' (jueves 10): 1:30 p.m. Trabaja con empresas de Estados Unidos desde Latinoamérica (Howdy); 2:00 p.m. Todo lo que necesitas saber para trabajar con IA (Pasho); 3:00 p.m. Comida (En la sede); 4:00 p.m. Lvl up your AI game (Markos Aguilar); 5:00 p.m. Efectividad antes que escalabilidad (Leonardo Daniel León Gutiérrez); 6:00 p.m. Cierra la sede y el registro (Sigues desde casa). 'Arma equipo en la mesa de ideas.'
- Idea 1: Recorte (reels desde video largo)
- Alcance del sabado (entra/fuera)
- Alcance del sabado (entra/fuera)

## God Nodes (most connected - your core abstractions)
1. `ADR 0008: Decisiones del grilling para el MVP del companion` - 20 edges
2. `Deskathon: información elemental` - 12 edges
3. `Companion Arquitectura` - 9 edges
4. `Criterios del jurado: 100 puntos + 10 extra` - 8 edges
5. `La entrega (slide 14): repo público, video máx 2 min, descripción` - 7 edges
6. `Fechas y horarios del evento (10 al 12 dic 2026, UTC-6)` - 7 edges
7. `Pilar del proyecto: Agentes para todos` - 7 edges
8. `Agentes y acciones MCP (agent.actions read/write)` - 6 edges
9. `Construir paneles de Deska (community panels)` - 6 edges
10. `Nucleo por maquina (Python, FastAPI, bind 127.0.0.1)` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Cinco niveles: Ojos, Sistema, Estados, Puerta, Video` --conceptually_related_to--> `Video de 2 minutos: estructura por tiempos`  [EXTRACTED]
  docs/reglas-concurso/charla-dia-01-entrega.md → docs/img/dia01-lvl5-video.png
- `dia01-mapa-niveles.png: slide 'EL MAPA - Cinco niveles para que funcione sin...': 1 Ojos: Que el agente vea lo que construyó; 2 Sistema: Tu gusto, por escrito; 3 Estados: Lo que pasa cuando no estás; 4 Puerta: Un repo público, y nada abierto; 5 Video: Dos minutos que se explican solos.` --references--> `Cinco niveles: Ojos, Sistema, Estados, Puerta, Video`  [EXTRACTED]
  docs/img/dia01-mapa-niveles.png → docs/reglas-concurso/charla-dia-01-entrega.md
- `Cierre de entregas 12:00 p.m. sábado 12 dic 2026 (charla)` --semantically_similar_to--> `Cierre de entregas 12:00 p.m. (sábado 12 dic 2026)`  [INFERRED] [semantically similar]
  docs/reglas-concurso/charla-dia-01-entrega.md → docs/reglas-concurso/informacion-elemental.md
- `Descripción en 5 partes de 20 a 400 caracteres` --conceptually_related_to--> `La entrega (slide 14): repo público, video máx 2 min, descripción`  [INFERRED]
  docs/reglas-concurso/charla-dia-01-entrega.md → docs/reglas-concurso/informacion-elemental.md
- `Entrega del proyecto (charla día 01)` --semantically_similar_to--> `La entrega (slide 14): repo público, video máx 2 min, descripción`  [INFERRED] [semantically similar]
  docs/reglas-concurso/charla-dia-01-entrega.md → docs/reglas-concurso/informacion-elemental.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Architectural Analysis Tools** — docs_arquitectura_companion_arquitectura_semantic_lens, docs_arquitectura_companion_arquitectura_route_probe, docs_arquitectura_companion_arquitectura_focus_chip [EXTRACTED 0.90]
- **Ideas candidatas del pilar** — docs_reglas_concurso_pilar_agentes_para_todos_idea_recorte, docs_reglas_concurso_pilar_agentes_para_todos_idea_vitrina, docs_reglas_concurso_pilar_agentes_para_todos_idea_equipo_investiga [EXTRACTED 1.00]
- **Companion Architecture Evolution** — docs_adr_0005_companion_local_remoto_md, docs_adr_0006_stack_frontend_escalable_md, docs_adr_0007_arquitectura_tipo_t3_md [EXTRACTED 1.00]
- **Arquitectura del companion** — docs_arquitectura_idea_final_nucleo_fastapi, docs_arquitectura_idea_final_sse_post, docs_arquitectura_idea_final_tunel_ssh, docs_arquitectura_idea_final_frontend_react_vite, docs_arquitectura_idea_final_puente_claude_cli [EXTRACTED 1.00]
- **Núcleo companion** — docs_arquitectura_companion_arquitectura_api, docs_arquitectura_companion_arquitectura_auth, docs_arquitectura_companion_arquitectura_rules, docs_arquitectura_companion_arquitectura_dry, docs_arquitectura_companion_arquitectura_sens, docs_arquitectura_companion_arquitectura_bridge [EXTRACTED 1.00]
- **Criterios del jurado (100 pts + 10 extra)** — docs_reglas_concurso_informacion_elemental_criterio_resultado, docs_reglas_concurso_informacion_elemental_criterio_agentes, docs_reglas_concurso_informacion_elemental_criterio_consumidor, docs_reglas_concurso_informacion_elemental_criterio_originalidad, docs_reglas_concurso_informacion_elemental_criterio_video, docs_reglas_concurso_informacion_elemental_criterio_extra_deska [EXTRACTED 1.00]
- **Requisitos de entrega** — docs_reglas_concurso_informacion_elemental_entrega, docs_reglas_concurso_informacion_elemental_cierre_entregas, docs_reglas_concurso_charla_dia_01_entrega_descripcion_5_partes [INFERRED 0.85]
- **Archify Viewer Tools** — docs_arquitectura_companion_arquitectura_toolbar, docs_arquitectura_companion_arquitectura_route_probe, docs_arquitectura_companion_arquitectura_semantic_lens, docs_arquitectura_companion_arquitectura_radar, docs_arquitectura_companion_arquitectura_semantic_passport [INFERRED 0.90]
- **Deskathon Project Selection & Feasibility** — recorte_project, pedestal_project, companion_project [INFERRED 0.90]

## Communities (19 total, 7 thin omitted)

### Community 0 - "Project Architecture ADRs"
Cohesion: 0.10
Nodes (25): Cierre de entregas 12:00 p.m. sábado 12 dic 2026 (charla), Descripción en 5 partes de 20 a 400 caracteres, Entrega del proyecto (charla día 01), Repo con historial de trabajo desde el inicio (git log), Deskathon: información elemental, Agenda del jueves 10 (slide 17), Arranque jueves 10, 1:00 p.m., Ayuda: Discord #deskathon-preguntas y #deskathon-dudas (+17 more)

### Community 1 - "System Integration and Interface"
Cohesion: 0.14
Nodes (21): ADR 0008: Decisiones del grilling para el MVP del companion, Acciones del panel de Deska: read y write con aprobación, Alcance del aviso: solo lo abierto ahora, Aviso flotante de consecuencias (psutil), Criterio de MVP terminado: ciclo completo en Linux y UI del navegador, La cuarentena nunca se borra sola, Cuarentena real con restauración, Deska no recibe datos en vivo (botón Analizar manual) (+13 more)

### Community 2 - "Architectural Semantic Presets"
Cohesion: 0.12
Nodes (18): Panel de Deska con JS puro, Cargar un panel en Deska: requisitos y guia, Mensajes de error comunes al cargar, Build a panel: Load a folder, Requisitos para que la carpeta cargue, Versiones de sdk (1 a 6), Construir paneles de Deska (community panels), Agentes y acciones MCP (agent.actions read/write) (+10 more)

### Community 3 - "Python System Utilities"
Cohesion: 0.13
Nodes (16): Criterios del jurado: 100 puntos (+10 extra Deska), Entrega: sábado 12, 12:00 p.m., Entregables: repo público, video 2 min, descripción en 5 partes (20-400 caracteres), Extra +10: integrado a Deska como community panel, Video de 2 minutos: estructura por tiempos, dia01-criterios-jurado.png: slide 'CIERRE / CRITERIOS DEL JURADO - Cómo se ganan los 100 puntos' (Deskathon 2026 Live día 01): Resultado de punta a punta 30; Los agentes hacen el trabajo 25; Para el consumidor 20; Originalidad 15; Video y descripción 10; Extra: integrado a Deska +10. 'Criterios del jurado publicados en deskathon.deska.dev: 100 puntos, más hasta 10 de extra por integrarse a Deska.', dia01-entrega.png: slide 'LA ENTREGA - SÁBADO 12, 12:00 P.M., HORA D...': 'El sábado a las 12:00 p.m., el jurado ve su proyecto sin ustedes.' Repositorio: Público, con código hecho desde el arranque. Video: De hasta 2 minutos. Descripción: En 5 partes, de 20 a 400 caracteres cada una. 'Reglas de entrega y criterios del jurado, publicados en deskathon.deska.dev.', dia01-lvl5-video-2.png: slide 'LVL 5, VIDEO - Dos minutos que se explican solos' con guion por tiempos: 0:00 Para quién es y qué problema le quita, en una frase; 0:10 El flujo principal, de corrido, en la URL pública; 1:10 Qué hacen los agentes por dentro; 1:35 Un número que midieron y contra qué; 1:50 La URL y el repo, en pantalla. 'Propuesta de estructura para esta plática, a partir de los criterios del jurado.' (+8 more)

### Community 4 - "Core Application Functions"
Cohesion: 0.26
Nodes (8): backlinks(), errors(), load(), main(), new(), parse(), table(), write_index()

### Community 5 - "Database Indexing and Storage"
Cohesion: 0.19
Nodes (13): Archify 3.3.4, Companion Arquitectura, Focus Chip / Passport, Overview Map (Radar), Visual Presets, Semantic Radar, Núcleo companion, Route Probe (+5 more)

### Community 6 - "Project Documentation"
Cohesion: 0.18
Nodes (10): Idea final: companion de recursos, Companion de recursos (mide, recomienda, persona ejecuta), Contrato de datos report@1, Cuarentena con registro JSON (nunca borrar), Flujo analizar, explicar, plan (dry-run), apply, Frontend React + Vite estatico, Nucleo por maquina (Python, FastAPI, bind 127.0.0.1), Puente con IA via claude -p (+2 more)

### Community 7 - "Plataforma Deska Documentation"
Cohesion: 0.22
Nodes (3): Resource Optimization Companion, Pedestal (3D Product Viewer), Recorte (Reels Creator)

### Community 8 - "String Parsing and Regex"
Cohesion: 0.20
Nodes (10): API y SSE, Emparejamiento, Puente con agentes, CLI de Claude, Panel de Deska, Dry-run y cuarentena, Navegador: React + Vite, Persona (+2 more)

### Community 9 - "Plataforma Deska"
Cohesion: 0.22
Nodes (10): dia01-mapa-niveles.png: slide 'EL MAPA - Cinco niveles para que funcione sin...': 1 Ojos: Que el agente vea lo que construyó; 2 Sistema: Tu gusto, por escrito; 3 Estados: Lo que pasa cuando no estás; 4 Puerta: Un repo público, y nada abierto; 5 Video: Dos minutos que se explican solos., Charla Deskathon día 01: entrega y método, Checklist para aplicar a nuestro proyecto, Cinco niveles: Ojos, Sistema, Estados, Puerta, Video, Mismo modelo, más puntos (52.5% a 65.5% solo con entorno), Nivel 1: Ojos (dale al agente un espejo), Lo que cambió en noviembre (comprobar código es la noticia), Cómo se hizo el sitio del Deskathon (4 reglas, 16 días, 25 PRs, 160 pruebas) (+2 more)

### Community 10 - "re"
Cohesion: 0.20
Nodes (10): Pilar del proyecto: Agentes para todos, Criterios de revision del pilar, Idea 3: Equipo que investiga y decide, Leccion de paneles existentes (ninguno cumple el pilar), Regla de decision: resultado terminado para quien no programa, Resultado terminado (criterios de aceptacion verificables), README de Deskathon, Cronograma del Deskathon (+2 more)

### Community 11 - "Cierre de registro (1:00 vs 6:00 p.m., por confirmar)"
Cohesion: 0.25
Nodes (8): Captura Deskathon 2026 Live dia 01: slide MISMO MODELO '+13 puntos, sin cambiar el modelo. De 52.5% a 65.5%: solo cambiaron las herramientas, el contexto y la retroalimentacion que tenia el agente.' Fuente: State of AI Report 2026, Air Street Capital, 8 de octubre de 2026, 100 tareas SWE-bench Verified, modelo GLM-5.1, Mejora de +13 puntos (52.5% a 65.5%) sin cambiar el modelo, solo herramientas, contexto y retroalimentacion, Captura Live dia 01: slide 'LVL 1 Ojos. Dale al agente un espejo.' con pintura de Quentin Massys, El cambista y su mujer, 1514, Museo del Louvre, Paris (detalle del espejo convexo), Nivel 1 Ojos: darle al agente un espejo (ver su propio resultado), Slide 'LO QUE CAMBIO EN NOVIEMBRE: Los agentes ya ven, publican y revisan': 5 nov Cursor publica apps hechas por un agente solo si pasan revisiones; 9 nov llaves y contrasenas en ajustes de Claude Code subidos a repos publicos; 17 nov GitHub Copilot abre el navegador para probar lo que hizo; 23 nov Claude Ship agentes que revisan, corrigen y aprueban pull requests; 30 nov Codex Cloud con navegador, Cursor pasa a llamarse Grok Build. 'Escribir codigo ya no es la noticia. Comprobarlo, si.', Escribir codigo ya no es la noticia, comprobarlo si (agentes ven, publican y revisan), Slide 'EL SITIO DEL DESKATHON: Asi se hizo el sitio': 1 Un agente por rama (cada uno en su propia copia del repo); 2 Algo que correr (tipos, pruebas, lint y build antes de cada PR); 3 Ojos (capturas reales en un navegador, no solo pruebas); 4 Una persona responde (PR chicos, alguien que los revisa y los firma). Cifras: 16 dias, 25 pull requests, 160 pruebas; repositorio del sitio del 24 de noviembre al 9 de diciembre de 2026, Cuatro practicas: un agente por rama, algo que correr, ojos, una persona responde

## Knowledge Gaps
- **80 isolated node(s):** `Slide 16/18 '¿Dudas?' (Ayuda): Discord #deskathon-preguntas (preguntas para el stream, Pasho responde al aire); Discord #deskathon-dudas (reglas, entrega, proyecto); En la sede: pregúntale al staff; QR a deskathon.deska.dev/en-vivo`, `Slide 17/18 'Lo que sigue hoy' (jueves 10): 1:30 p.m. Trabaja con empresas de Estados Unidos desde Latinoamérica (Howdy); 2:00 p.m. Todo lo que necesitas saber para trabajar con IA (Pasho); 3:00 p.m. Comida (En la sede); 4:00 p.m. Lvl up your AI game (Markos Aguilar); 5:00 p.m. Efectividad antes que escalabilidad (Leonardo Daniel León Gutiérrez); 6:00 p.m. Cierra la sede y el registro (Sigues desde casa). 'Arma equipo en la mesa de ideas.'`, `Slide 09/18 'El reto' (file slide-10-no-chat.png): "Construye un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan un trabajo completo por ella. No solo que le respondan."`, `Repo con historial de trabajo desde el inicio (git log)`, `Agenda del jueves 10 (slide 17)` (+75 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 87 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Deskathon: información elemental` connect `Project Architecture ADRs` to `Plataforma Deska`, `re`, `Project Documentation`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `La entrega (slide 14): repo público, video máx 2 min, descripción` (e.g. with `Descripción en 5 partes de 20 a 400 caracteres` and `Entrega del proyecto (charla día 01)`) actually correct?**
  _`La entrega (slide 14): repo público, video máx 2 min, descripción` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Slide 16/18 '¿Dudas?' (Ayuda): Discord #deskathon-preguntas (preguntas para el stream, Pasho responde al aire); Discord #deskathon-dudas (reglas, entrega, proyecto); En la sede: pregúntale al staff; QR a deskathon.deska.dev/en-vivo`, `Slide 17/18 'Lo que sigue hoy' (jueves 10): 1:30 p.m. Trabaja con empresas de Estados Unidos desde Latinoamérica (Howdy); 2:00 p.m. Todo lo que necesitas saber para trabajar con IA (Pasho); 3:00 p.m. Comida (En la sede); 4:00 p.m. Lvl up your AI game (Markos Aguilar); 5:00 p.m. Efectividad antes que escalabilidad (Leonardo Daniel León Gutiérrez); 6:00 p.m. Cierra la sede y el registro (Sigues desde casa). 'Arma equipo en la mesa de ideas.'`, `Slide 09/18 'El reto' (file slide-10-no-chat.png): "Construye un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan un trabajo completo por ella. No solo que le respondan."` to the rest of the system?**
  _80 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Project Architecture ADRs` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `Construir paneles de Deska (community panels)` connect `Architectural Semantic Presets` to `re`, `Project Documentation`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `System Integration and Interface` be split into smaller, more focused modules?**
  _Cohesion score 0.1380952380952381 - nodes in this community are weakly interconnected._
- **Why does `Cinco niveles: Ojos, Sistema, Estados, Puerta, Video` connect `Plataforma Deska` to `Python System Utilities`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._