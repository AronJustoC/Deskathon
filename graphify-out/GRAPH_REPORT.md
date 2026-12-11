# Graph Report - Deskathon  (2026-12-11)

## Corpus Check
- 35 files · ~0 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 261 nodes · 291 edges · 38 communities (16 shown, 22 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Esquema report@1 / Núcleo por máquina (Python, FastAPI, bind
- Deskathon: información elemental / Criterios del jurado: 100
- ADR 0008: Decisiones del grilling para el MVP del companion 
- ADR 0010 Arquitectura hexagonal del nucleo y monorepo / ADR 
- Construir paneles de Deska (community panels) / Agentes y ac
- API v1 (snapshot, stream, plan, apply, restore, quarantine, 
- Video de 2 minutos: estructura por tiempos / Extra +10: inte
- adr.py / main()
- Core / Panel de Deska
- Pilar del proyecto: Agentes para todos / README de Deskathon
- Ejecutor (solo implementa, en paralelo) / Orquestación + loo
- Archify Focus / Archify View
- Charla Deskathon día 01: entrega y método / Cinco niveles: O
- Nivel 1 Ojos: darle al agente un espejo (ver su propio resul
- ADR 0001: Editor de foros vs creador de reels / ADR 0002: En
- Cuatro roles: orquestador, planificador, ejecutor, validador
- Pruebas UI: Vitest + Testing Library; Playwright solo Ubuntu
- Plantilla de ADR / Estructura ADR: contexto, decision, alter
- Archify Reader Layout / Archify Viewer Chrome Layout
- Slide 10/18 'El reto: No queremos otro chat' (tachado). Pide
- Slide 16/18 '¿Dudas?' (Ayuda): Discord #deskathon-preguntas 
- Slide 17/18 'Lo que sigue hoy' (jueves 10): 1:30 p.m. Trabaj
- Idea 1: Recorte (reels desde video largo) / Idea 2: Vitrina 
- bun + Biome
- Solo espanol, textos en un modulo
- Tailwind + shadcn/ui
- Archify
- Archify Outline
- Archify Presentation
- Pendientes no verificados del backend
- Slide 06: Cuatro roles (orquestar)
- Slide 07: En paralelo, avanza más rápido
- Slide 09: Repite hasta llegar al resultado
- Slide 11: Orquestación + loop

## God Nodes (most connected - your core abstractions)
1. `ADR 0008: Decisiones del grilling para el MVP del companion` - 20 edges
2. `Deskathon: información elemental` - 12 edges
3. `ADR 0010 Arquitectura hexagonal del nucleo y monorepo` - 11 edges
4. `ADR 0011 Arquitectura del frontend de la etapa 1` - 11 edges
5. `Criterios del jurado: 100 puntos + 10 extra` - 8 edges
6. `Esquema report@1` - 7 edges
7. `Núcleo por máquina (Python, FastAPI, bind 127.0.0.1)` - 7 edges
8. `La entrega (slide 14): repo público, video máx 2 min, descripción` - 7 edges
9. `Fechas y horarios del evento (10 al 12 dic 2026, UTC-6)` - 7 edges
10. `Pilar del proyecto: Agentes para todos` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Cuarentena con registro JSON y restauración` --semantically_similar_to--> `Cuarentena (nunca se borra sola)`  [INFERRED] [semantically similar]
  docs/arquitectura/idea-final.md → docs/arquitectura/contrato-report-v1.md
- `Cinco niveles: Ojos, Sistema, Estados, Puerta, Video` --conceptually_related_to--> `Video de 2 minutos: estructura por tiempos`  [EXTRACTED]
  docs/reglas-concurso/charla-dia-01-entrega.md → docs/img/dia01-lvl5-video.png
- `dia01-mapa-niveles.png: slide 'EL MAPA - Cinco niveles para que funcione sin...': 1 Ojos: Que el agente vea lo que construyó; 2 Sistema: Tu gusto, por escrito; 3 Estados: Lo que pasa cuando no estás; 4 Puerta: Un repo público, y nada abierto; 5 Video: Dos minutos que se explican solos.` --references--> `Cinco niveles: Ojos, Sistema, Estados, Puerta, Video`  [EXTRACTED]
  docs/img/dia01-mapa-niveles.png → docs/reglas-concurso/charla-dia-01-entrega.md
- `Cierre de entregas 12:00 p.m. sábado 12 dic 2026 (charla)` --semantically_similar_to--> `Cierre de entregas 12:00 p.m. (sábado 12 dic 2026)`  [INFERRED] [semantically similar]
  docs/reglas-concurso/charla-dia-01-entrega.md → docs/reglas-concurso/informacion-elemental.md
- `Descripción en 5 partes de 20 a 400 caracteres` --conceptually_related_to--> `La entrega (slide 14): repo público, video máx 2 min, descripción`  [INFERRED]
  docs/reglas-concurso/charla-dia-01-entrega.md → docs/reglas-concurso/informacion-elemental.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Archify Semantic Interaction Suite** — docs_arquitectura_companion_arquitectura_archify_focus, docs_arquitectura_companion_arquitectura_archify_finder, docs_arquitectura_companion_arquitectura_archify_routeprobe, docs_arquitectura_companion_arquitectura_archify_semanticlens [EXTRACTED 0.90]
- **Flujo de Análisis Deska** — docs_arquitectura_companion_arquitectura_panel, docs_arquitectura_companion_arquitectura_dagent, docs_arquitectura_companion_arquitectura_core [EXTRACTED 0.90]
- **Archify Layout System** — docs_arquitectura_companion_arquitectura_archify_readerlayout, docs_arquitectura_companion_arquitectura_archify_viewerchromelayout, docs_arquitectura_companion_arquitectura_archify_view [EXTRACTED 0.95]
- **Ideas candidatas del pilar** — docs_reglas_concurso_pilar_agentes_para_todos_idea_recorte, docs_reglas_concurso_pilar_agentes_para_todos_idea_vitrina, docs_reglas_concurso_pilar_agentes_para_todos_idea_equipo_investiga [EXTRACTED 1.00]
- **Companion Architecture Evolution** — docs_adr_0006_stack_frontend_escalable_md, docs_adr_0007_arquitectura_tipo_t3_md [EXTRACTED 1.00]
- **Cuatro roles de orquestación** — docs_orquestacion_imagenes_slide_06_cuatro_roles_orquestador, docs_orquestacion_imagenes_slide_06_cuatro_roles_planificador, docs_orquestacion_imagenes_slide_06_cuatro_roles_ejecutor, docs_orquestacion_imagenes_slide_06_cuatro_roles_validador [EXTRACTED 1.00]
- **Ciclo plan, apply, restore con cuarentena** — docs_arquitectura_contrato_report_v1_plan_apply, docs_arquitectura_contrato_report_v1_cuarentena, docs_arquitectura_contrato_report_v1_recomendaciones [EXTRACTED 1.00]
- **Arquitectura local del companion** — docs_arquitectura_idea_final_nucleo, docs_arquitectura_idea_final_sse_post, docs_arquitectura_idea_final_sesion, docs_arquitectura_idea_final_frontend [EXTRACTED 1.00]
- **Arquitectura etapa 1: ADR 0010, ADR 0011 y sus especificaciones** — docs_adr_0010_arquitectura_nucleo_adr0010, docs_adr_0011_arquitectura_frontend_adr0011, docs_arquitectura_especificacion_backend_spec, docs_arquitectura_especificacion_frontend_spec [EXTRACTED 1.00]
- **Criterios del jurado (100 pts + 10 extra)** — docs_reglas_concurso_informacion_elemental_criterio_resultado, docs_reglas_concurso_informacion_elemental_criterio_agentes, docs_reglas_concurso_informacion_elemental_criterio_consumidor, docs_reglas_concurso_informacion_elemental_criterio_originalidad, docs_reglas_concurso_informacion_elemental_criterio_video, docs_reglas_concurso_informacion_elemental_criterio_extra_deska [EXTRACTED 1.00]
- **Requisitos de entrega** — docs_reglas_concurso_informacion_elemental_entrega, docs_reglas_concurso_informacion_elemental_cierre_entregas, docs_reglas_concurso_charla_dia_01_entrega_descripcion_5_partes [INFERRED 0.85]
- **Flujo de aprobacion plan a apply a cuarentena** — docs_arquitectura_especificacion_frontend_flujo_aprobacion, docs_arquitectura_especificacion_backend_api_v1, docs_arquitectura_contrato_report_v1_cuarentena, docs_arquitectura_especificacion_backend_lista_protegida [INFERRED 0.85]
- **Deskathon Project Selection & Feasibility** — recorte_project, pedestal_project, companion_project [INFERRED 0.90]

## Communities (38 total, 22 thin omitted)

### Community 0 - "Esquema report@1 / Núcleo por máquina (Python, FastAPI, bind"
Cohesion: 0.08
Nodes (31): Plan etapa 1: companion sin integración con Deska, Etapa 1 (companion sin Deska), Fuera de etapa 1 (Deska, VRAM, pip/npm, collector), Hitos H1-H7, Paso 0: fijar contrato report@1, Reparto por capas (A núcleo Python, B UI y empaquetado), Riesgos etapa 1 (PyInstaller, AccessDenied, cuarentena entre discos), Una pagina con tres zonas sin router (+23 more)

### Community 1 - "Deskathon: información elemental / Criterios del jurado: 100"
Cohesion: 0.09
Nodes (27): Cierre de entregas 12:00 p.m. sábado 12 dic 2026 (charla), Descripción en 5 partes de 20 a 400 caracteres, Entrega del proyecto (charla día 01), Repo con historial de trabajo desde el inicio (git log), Deskathon: información elemental, Agenda del jueves 10 (slide 17), Arranque jueves 10, 1:00 p.m., Ayuda: Discord #deskathon-preguntas y #deskathon-dudas (+19 more)

### Community 2 - "ADR 0008: Decisiones del grilling para el MVP del companion "
Cohesion: 0.14
Nodes (21): ADR 0008: Decisiones del grilling para el MVP del companion, Acciones del panel de Deska: read y write con aprobación, Alcance del aviso: solo lo abierto ahora, Aviso flotante de consecuencias (psutil), Criterio de MVP terminado: ciclo completo en Linux y UI del navegador, La cuarentena nunca se borra sola, Cuarentena real con restauración, Deska no recibe datos en vivo (botón Analizar manual) (+13 more)

### Community 3 - "ADR 0010 Arquitectura hexagonal del nucleo y monorepo / ADR "
Cohesion: 0.15
Nodes (14): ADR 0009 Plan etapa 1, ADR 0010 Arquitectura hexagonal del nucleo y monorepo, Toolchain uv, FastAPI, Pydantic v2, psutil, pytest, ruff, ADR 0011 Arquitectura del frontend de la etapa 1, React + Vite + TypeScript en ui/, Contrato report@1, Capas: domain, application, ports, adapters, api, CI backend: jobs contrato-dominio y empaquetado (+6 more)

### Community 4 - "Construir paneles de Deska (community panels) / Agentes y ac"
Cohesion: 0.12
Nodes (18): ADR 0005: Companion: local primero, remoto después, Cargar un panel en Deska: requisitos y guia, Mensajes de error comunes al cargar, Build a panel: Load a folder, Requisitos para que la carpeta cargue, Versiones de sdk (1 a 6), Construir paneles de Deska (community panels), Agentes y acciones MCP (agent.actions read/write) (+10 more)

### Community 5 - "API v1 (snapshot, stream, plan, apply, restore, quarantine, "
Cohesion: 0.13
Nodes (14): Emparejamiento por URL con token de un solo uso y cookie HttpOnly, Mapa fijo de codigos de error; 401 sin reintento, API v1 (snapshot, stream, plan, apply, restore, quarantine, explain), Casos de uso: AnalyzeSystem, BuildPlan, ApplyPlan, RestoreItem, ListQuarantine, Dominio: Recommendation, Plan, PlanItem, QuarantineEntry, Formato de error y 6 codigos, FsPathResolver (realpath, repos git, bases de datos), Lista protegida y lista blanca de caches (+6 more)

### Community 6 - "Video de 2 minutos: estructura por tiempos / Extra +10: inte"
Cohesion: 0.13
Nodes (16): Criterios del jurado: 100 puntos (+10 extra Deska), Entrega: sábado 12, 12:00 p.m., Entregables: repo público, video 2 min, descripción en 5 partes (20-400 caracteres), Extra +10: integrado a Deska como community panel, Video de 2 minutos: estructura por tiempos, dia01-criterios-jurado.png: slide 'CIERRE / CRITERIOS DEL JURADO - Cómo se ganan los 100 puntos' (Deskathon 2026 Live día 01): Resultado de punta a punta 30; Los agentes hacen el trabajo 25; Para el consumidor 20; Originalidad 15; Video y descripción 10; Extra: integrado a Deska +10. 'Criterios del jurado publicados en deskathon.deska.dev: 100 puntos, más hasta 10 de extra por integrarse a Deska.', dia01-entrega.png: slide 'LA ENTREGA - SÁBADO 12, 12:00 P.M., HORA D...': 'El sábado a las 12:00 p.m., el jurado ve su proyecto sin ustedes.' Repositorio: Público, con código hecho desde el arranque. Video: De hasta 2 minutos. Descripción: En 5 partes, de 20 a 400 caracteres cada una. 'Reglas de entrega y criterios del jurado, publicados en deskathon.deska.dev.', dia01-lvl5-video-2.png: slide 'LVL 5, VIDEO - Dos minutos que se explican solos' con guion por tiempos: 0:00 Para quién es y qué problema le quita, en una frase; 0:10 El flujo principal, de corrido, en la URL pública; 1:10 Qué hacen los agentes por dentro; 1:35 Un número que midieron y contra qué; 1:50 La URL y el repo, en pantalla. 'Propuesta de estructura para esta plática, a partir de los criterios del jurado.' (+8 more)

### Community 7 - "adr.py / main()"
Cohesion: 0.26
Nodes (8): backlinks(), errors(), load(), main(), new(), parse(), table(), write_index()

### Community 8 - "Core / Panel de Deska"
Cohesion: 0.22
Nodes (11): Browser, CI, Claude, Core, Agente de Deska, deska.storage, Panel de Deska, Persona (+3 more)

### Community 9 - "Pilar del proyecto: Agentes para todos / README de Deskathon"
Cohesion: 0.20
Nodes (10): Pilar del proyecto: Agentes para todos, Criterios de revision del pilar, Idea 3: Equipo que investiga y decide, Leccion de paneles existentes (ninguno cumple el pilar), Regla de decision: resultado terminado para quien no programa, Resultado terminado (criterios de aceptacion verificables), README de Deskathon, Cronograma del Deskathon (+2 more)

### Community 10 - "Ejecutor (solo implementa, en paralelo) / Orquestación + loo"
Cohesion: 0.25
Nodes (6): Ejecutor (solo implementa, en paralelo), Orquestador (decide y reparte), Planificador (investiga y arma el plan), Validador (revisa que esté bien), Ejecución en fila (una tras otra), Comando /loop (y /goal)

### Community 11 - "Archify Focus / Archify View"
Cohesion: 0.29
Nodes (8): Archify Finder, Archify Focus, Archify Guide, Archify Intent Trace, Archify Radar, Archify Route Probe, Archify Semantic Lens, Archify View

### Community 12 - "Charla Deskathon día 01: entrega y método / Cinco niveles: O"
Cohesion: 0.29
Nodes (8): dia01-mapa-niveles.png: slide 'EL MAPA - Cinco niveles para que funcione sin...': 1 Ojos: Que el agente vea lo que construyó; 2 Sistema: Tu gusto, por escrito; 3 Estados: Lo que pasa cuando no estás; 4 Puerta: Un repo público, y nada abierto; 5 Video: Dos minutos que se explican solos., Charla Deskathon día 01: entrega y método, Checklist para aplicar a nuestro proyecto, Cinco niveles: Ojos, Sistema, Estados, Puerta, Video, Mismo modelo, más puntos (52.5% a 65.5% solo con entorno), Nivel 1: Ojos (dale al agente un espejo), Lo que cambió en noviembre (comprobar código es la noticia), Cómo se hizo el sitio del Deskathon (4 reglas, 16 días, 25 PRs, 160 pruebas)

### Community 13 - "Nivel 1 Ojos: darle al agente un espejo (ver su propio resul"
Cohesion: 0.25
Nodes (8): Captura Deskathon 2026 Live dia 01: slide MISMO MODELO '+13 puntos, sin cambiar el modelo. De 52.5% a 65.5%: solo cambiaron las herramientas, el contexto y la retroalimentacion que tenia el agente.' Fuente: State of AI Report 2026, Air Street Capital, 8 de octubre de 2026, 100 tareas SWE-bench Verified, modelo GLM-5.1, Mejora de +13 puntos (52.5% a 65.5%) sin cambiar el modelo, solo herramientas, contexto y retroalimentacion, Captura Live dia 01: slide 'LVL 1 Ojos. Dale al agente un espejo.' con pintura de Quentin Massys, El cambista y su mujer, 1514, Museo del Louvre, Paris (detalle del espejo convexo), Nivel 1 Ojos: darle al agente un espejo (ver su propio resultado), Slide 'LO QUE CAMBIO EN NOVIEMBRE: Los agentes ya ven, publican y revisan': 5 nov Cursor publica apps hechas por un agente solo si pasan revisiones; 9 nov llaves y contrasenas en ajustes de Claude Code subidos a repos publicos; 17 nov GitHub Copilot abre el navegador para probar lo que hizo; 23 nov Claude Ship agentes que revisan, corrigen y aprueban pull requests; 30 nov Codex Cloud con navegador, Cursor pasa a llamarse Grok Build. 'Escribir codigo ya no es la noticia. Comprobarlo, si.', Escribir codigo ya no es la noticia, comprobarlo si (agentes ven, publican y revisan), Slide 'EL SITIO DEL DESKATHON: Asi se hizo el sitio': 1 Un agente por rama (cada uno en su propia copia del repo); 2 Algo que correr (tipos, pruebas, lint y build antes de cada PR); 3 Ojos (capturas reales en un navegador, no solo pruebas); 4 Una persona responde (PR chicos, alguien que los revisa y los firma). Cifras: 16 dias, 25 pull requests, 160 pruebas; repositorio del sitio del 24 de noviembre al 9 de diciembre de 2026, Cuatro practicas: un agente por rama, algo que correr, ojos, una persona responde

### Community 14 - "ADR 0001: Editor de foros vs creador de reels / ADR 0002: En"
Cohesion: 0.29
Nodes (3): Resource Optimization Companion, Pedestal (3D Product Viewer), Recorte (Reels Creator)

### Community 15 - "Cuatro roles: orquestador, planificador, ejecutor, validador"
Cohesion: 0.40
Nodes (6): Agentes y skills disponibles (ECC, codex, agy, opencode), Cuatro roles: orquestador, planificador, ejecutor, validador, Loop hasta criterio de aceptacion con tope de intentos, Orquestacion + loop: comportamiento objetivo, Paralelo con depende_de, Pendientes de orquestacion (conflictos en paralelo, skill de loop con tope)

## Ambiguous Edges - Review These
- `Core` → `Agente de Deska`  [AMBIGUOUS]
  docs/arquitectura/companion-arquitectura.html · relation: calls

## Knowledge Gaps
- **103 isolated node(s):** `Slide 16/18 '¿Dudas?' (Ayuda): Discord #deskathon-preguntas (preguntas para el stream, Pasho responde al aire); Discord #deskathon-dudas (reglas, entrega, proyecto); En la sede: pregúntale al staff; QR a deskathon.deska.dev/en-vivo`, `Slide 17/18 'Lo que sigue hoy' (jueves 10): 1:30 p.m. Trabaja con empresas de Estados Unidos desde Latinoamérica (Howdy); 2:00 p.m. Todo lo que necesitas saber para trabajar con IA (Pasho); 3:00 p.m. Comida (En la sede); 4:00 p.m. Lvl up your AI game (Markos Aguilar); 5:00 p.m. Efectividad antes que escalabilidad (Leonardo Daniel León Gutiérrez); 6:00 p.m. Cierra la sede y el registro (Sigues desde casa). 'Arma equipo en la mesa de ideas.'`, `Slide 09/18 'El reto' (file slide-10-no-chat.png): "Construye un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan un trabajo completo por ella. No solo que le respondan."`, `Hitos H1-H7`, `Riesgos etapa 1 (PyInstaller, AccessDenied, cuarentena entre discos)` (+98 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 114 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Deskathon: información elemental` connect `Deskathon: información elemental / Criterios del jurado: 100` to `Pilar del proyecto: Agentes para todos / README de Deskathon`, `Construir paneles de Deska (community panels) / Agentes y ac`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **What connects `Slide 16/18 '¿Dudas?' (Ayuda): Discord #deskathon-preguntas (preguntas para el stream, Pasho responde al aire); Discord #deskathon-dudas (reglas, entrega, proyecto); En la sede: pregúntale al staff; QR a deskathon.deska.dev/en-vivo`, `Slide 17/18 'Lo que sigue hoy' (jueves 10): 1:30 p.m. Trabaja con empresas de Estados Unidos desde Latinoamérica (Howdy); 2:00 p.m. Todo lo que necesitas saber para trabajar con IA (Pasho); 3:00 p.m. Comida (En la sede); 4:00 p.m. Lvl up your AI game (Markos Aguilar); 5:00 p.m. Efectividad antes que escalabilidad (Leonardo Daniel León Gutiérrez); 6:00 p.m. Cierra la sede y el registro (Sigues desde casa). 'Arma equipo en la mesa de ideas.'`, `Slide 09/18 'El reto' (file slide-10-no-chat.png): "Construye un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan un trabajo completo por ella. No solo que le respondan."` to the rest of the system?**
  _103 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Esquema report@1 / Núcleo por máquina (Python, FastAPI, bind` be split into smaller, more focused modules?**
  _Cohesion score 0.08172043010752689 - nodes in this community are weakly interconnected._
- **Why does `Puertos y adaptadores (SensorPort, QuarantinePort, PathResolverPort, etc.)` connect `API v1 (snapshot, stream, plan, apply, restore, quarantine, ` to `ADR 0010 Arquitectura hexagonal del nucleo y monorepo / ADR `?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Deskathon: información elemental / Criterios del jurado: 100` be split into smaller, more focused modules?**
  _Cohesion score 0.09401709401709402 - nodes in this community are weakly interconnected._
- **Why does `Cuarentena (nunca se borra sola)` connect `Esquema report@1 / Núcleo por máquina (Python, FastAPI, bind` to `API v1 (snapshot, stream, plan, apply, restore, quarantine, `?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Core` and `Agente de Deska`?**
  _Edge tagged AMBIGUOUS (relation: calls) - confidence is low._