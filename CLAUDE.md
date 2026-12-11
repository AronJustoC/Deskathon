# Deskathon: instrucciones del proyecto

## Consultar primero el grafo

Antes de responder sobre el concurso (bases, criterios, horarios, reglas, entrega), la plataforma Deska, la investigación, las propuestas o las decisiones (ADR), consulta el grafo de conocimiento:

```bash
graphify query "<pregunta>"     # BFS, contexto amplio
graphify query "<pregunta>" --dfs   # trazar un camino concreto
graphify explain "<concepto>"   # explicar un nodo
```

Si el grafo no existe o está desactualizado, reconstrúyelo con `/graphify docs/` (o `graphify . --update`). Luego lee `graphify-out/GRAPH_REPORT.md` y cita la fuente (`source_file`) de cada dato.

Si el grafo y un documento se contradicen, gana el documento fuente y se corrige el grafo.

## Documentación

- Mapa de carpetas: `docs/README.md`.
- Decisiones: `docs/adr/`, con `python3 docs/adr/adr.py --check` antes de cerrar un cambio.

## Fuentes de verdad

- Horario de cierre de entregas: el documento `docs/reglas-concurso/informacion-elemental.md` dice 12:00 p.m. El cronograma publicado en la imagen de la agenda dice 1:00 p.m. Planear con 12:00 p.m. hasta confirmar con los organizadores.
