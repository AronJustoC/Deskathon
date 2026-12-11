# Charla Deskathon, día 01: entrega y método

Fuente: transmisión "Deskathon 2026 | Live día 01" (YouTube, canal de pasho | dev + ai). Notas tomadas de las diapositivas. Las imágenes están en `docs/img/dia01-*.png`.

Esta sección crece con las siguientes charlas.

## 1. Entrega del proyecto

Imagen: `docs/img/dia01-entrega.png`

| Qué | Requisito (charla) |
|---|---|
| Repositorio | Público, **con código hecho desde el arranque**. |
| Video | **De hasta 2 minutos.** |
| Descripción | **En 5 partes, de 20 a 400 caracteres cada una.** |

- Fecha límite: **sábado 12 de diciembre de 2026, 12:00 p.m.** El jurado revisa el proyecto **sin el equipo**.
- Las reglas de entrega y los criterios del jurado están publicados en deskathon.deska.dev.

Puntos a cuidar:
- El repo debe mostrar historial de trabajo desde el inicio, no un solo commit al final. Se nota en `git log`.
- La descripción va en 5 bloques. Cada bloque tiene entre 20 y 400 caracteres: si uno queda corto o largo, no cumple.

## 2. Lo que cambió en noviembre (contexto)

Imagen: `docs/img/dia01-noviembre.png`

| Fecha | Hecho |
|---|---|
| 5 nov | Cursor publica apps hechas por un agente, solo si pasan revisiones. |
| 9 nov | Llaves y contraseñas en ajustes de Claude Code, subidas a repos públicos. |
| 17 nov | GitHub Copilot abre el navegador para probar lo que hizo. |
| 23 nov | Claude Ship: agentes que revisan, corrigen y aprueban pull requests. |
| 30 nov | Codex Cloud con navegador. Cursor pasa a llamarse Grok Build. |

Idea de la charla: escribir código ya no es la noticia; **comprobarlo sí**.

Consecuencia para el proyecto: no basta con que el agente escriba código. Hay que verificar en un navegador y no subir secretos al repo.

## 3. Cinco niveles para que funcione sin ti

Imagen: `docs/img/dia01-mapa-niveles.png`

| Nivel | Nombre | Qué significa |
|---|---|---|
| 1 | Ojos | Que el agente vea lo que construyó. |
| 2 | Sistema | Tu gusto, por escrito. |
| 3 | Estados | Lo que pasa cuando no estás. |
| 4 | Puerta | Un repo público, y nada abierto. |
| 5 | Video | Dos minutos que se explican solos. |

Los niveles 1 a 5 sirven como lista de revisión del proyecto (ver sección 5).

### Nivel 1: Ojos

Imagen: `docs/img/dia01-nivel1-ojos.png`

Frase de la charla: "Dale al agente un espejo." La diapositiva usa el cuadro *El cambista y su mujer* (Quentin Massys, 1514, Museo del Louvre), donde el espejo convexo refleja la escena completa. La idea: el agente necesita ver el resultado real, no solo leer el código.

### Mismo modelo, más puntos

Imagen: `docs/img/dia01-mismo-modelo.png`

- De **52.5% a 65.5%** (+13 puntos) sin cambiar el modelo.
- Solo cambiaron las herramientas, el contexto y la retroalimentación que tenía el agente.
- Fuente citada en la diapositiva: State of AI Report 2026, Air Street Capital, 8 de octubre de 2026. Estudio controlado con 100 tareas de SWE-bench Verified y el modelo GLM-5.1.

Conclusión para nosotros: el resultado depende del entorno que rodea al agente (herramientas, contexto, ciclo de prueba), no solo del modelo.

## 4. Cómo se hizo el sitio del Deskathon

Imagen: `docs/img/dia01-sitio-deskathon.png`

Reglas de trabajo que usaron:
1. **Un agente por rama**, cada uno en su propia copia del repo.
2. **Algo que correr**: tipos, pruebas, lint y build antes de cada PR.
3. **Ojos**: capturas reales en un navegador, no solo pruebas.
4. **Una persona responde**: PRs chicos, y alguien que los revisa y los firma.

Cifras: **16 días**, **25 pull requests**, **160 pruebas**. Repositorio del sitio, del 24 de noviembre al 9 de diciembre de 2026.

## 5. Qué aplicar a nuestro proyecto

Checklist derivado de las diapositivas (pendiente de adaptar cuando lleguen más charlas):

- [ ] Repo público desde ahora, con commits pequeños desde el primer día.
- [ ] Una rama por agente o por tarea, PRs chicos y revisados por una persona.
- [ ] Antes de cada PR: tipos, pruebas, lint y build.
- [ ] Capturas reales del panel en navegador (o en Deska) como evidencia.
- [ ] Sin secretos en el repo ni en los ajustes que se suben.
- [ ] Descripción en 5 partes, cada una de 20 a 400 caracteres.
- [ ] Video de 2 minutos o menos que se entienda solo.
- [ ] Entrega antes del sábado 12 a las 12:00 p.m.

## 6. Pendiente

- Charlas siguientes (día 02 y posteriores): agregar cuando se compartan.
