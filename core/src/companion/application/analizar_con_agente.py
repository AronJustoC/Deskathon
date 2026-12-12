"""Prompt para el agente y validación de su salida (analisis@1). Sin I/O."""

from __future__ import annotations

import json
import re
from typing import Any

from pydantic import ValidationError

from companion.application.ports import RespuestaAgente
from companion.contract.analisis_v1 import PropuestaAgente
from companion.contract.report_v1 import Accion, ReportV1

# Rutas de usuario (Linux/Windows): nunca salen hacia el agente.
_RUTA_USUARIO = re.compile(
    r"(?:/home/|/root/|/Users/|/tmp/|[A-Za-z]:\\+Users)[^\s\"',;)]*", re.IGNORECASE
)


def ocultar_rutas(texto: str) -> str:
    """Sustituye rutas de usuario o temporales por [ruta]."""
    return _RUTA_USUARIO.sub("[ruta]", texto)


def _contexto(snapshot: ReportV1) -> dict[str, Any]:
    """Solo métricas, nombres de procesos e ids; sin rutas ni textos libres."""
    return {
        "cpu": snapshot.cpu.model_dump(mode="json") if snapshot.cpu else None,
        "ram": snapshot.ram.model_dump(mode="json") if snapshot.ram else None,
        "disco": (
            {
                "libre_bytes": snapshot.disco.libre_bytes,
                "total_bytes": snapshot.disco.total_bytes,
            }
            if snapshot.disco
            else None
        ),
        "procesos_top": [
            {
                "nombre": p.nombre,
                "cpu_porcentaje": p.cpu_porcentaje,
                "memoria_bytes": p.memoria_bytes,
            }
            for p in (snapshot.procesos.top or [])
        ]
        if snapshot.procesos
        else None,
        "recomendaciones": [
            {
                "id": r.id,
                "tipo": r.tipo.value,
                "tamano_bytes": r.tamano_bytes,
                "riesgo": r.riesgo.value,
            }
            for r in (snapshot.recomendaciones or [])
        ],
        "recomendaciones_sistema": [
            {
                "id": r.id,
                "tipo": r.tipo.value,
                "proceso": r.proceso.nombre if r.proceso else None,
                "metrica": r.metrica.value,
                "valor": r.valor,
                "umbral": r.umbral,
                "accion_sugerida": r.accion.value,
                "riesgo": r.riesgo.value,
            }
            for r in (snapshot.recomendaciones_sistema or [])
        ],
    }


def construir_prompt(snapshot: ReportV1) -> str:
    acciones = ", ".join([*(a.value for a in Accion), "mover_a_cuarentena"])
    datos = json.dumps(_contexto(snapshot), ensure_ascii=False, default=str)
    prompt = (
        "Eres un asistente de mantenimiento del sistema. Analiza el snapshot y propone "
        "acciones priorizadas sobre las recomendaciones existentes.\n"
        "Responde SOLO con JSON, sin texto adicional, con esta forma exacta:\n"
        '{"propuestas":[{"recomendacion_id":"...","accion":"...",'
        '"justificacion":"...","orden":1}]}\n'
        f"- accion debe ser una de: {acciones}.\n"
        "- mover_a_cuarentena solo para ids de 'recomendaciones' (archivos de disco), "
        "nunca para 'recomendaciones_sistema'. Es reversible: no borra nada.\n"
        "- Si una recomendación de disco es caché o archivos temporales regenerables, "
        "propón mover_a_cuarentena en vez de solo_informar: es la forma de liberar espacio.\n"
        "- recomendacion_id debe ser un id presente en el snapshot; no inventes ids.\n"
        "- justificacion: máximo 400 caracteres, en español.\n"
        "- orden: entero >= 1, 1 es la más urgente.\n"
        f"Snapshot:\n{datos}"
    )
    return ocultar_rutas(prompt)


def _extraer_json(texto: str) -> dict[str, Any] | None:
    """Primer objeto JSON decodificable dentro del texto (tolera basura alrededor)."""
    decodificador = json.JSONDecoder()
    for m in re.finditer(r"\{", texto):
        try:
            obj, _ = decodificador.raw_decode(texto, m.start())
        except ValueError:
            continue
        if isinstance(obj, dict):
            return obj
    return None


def validar_salida(texto: str, snapshot: ReportV1, harness: str) -> RespuestaAgente:
    """Nunca lanza: todo fallo va en `RespuestaAgente.error`."""

    def error(msg: str) -> RespuestaAgente:
        return RespuestaAgente(propuestas=[], error=f"{harness}: {msg}")

    try:
        datos = _extraer_json(texto)
        if datos is None:
            return error("la salida no contiene JSON válido")
        crudas = datos.get("propuestas")
        if not isinstance(crudas, list):
            return error("falta la lista 'propuestas'")

        ids = {r.id for r in snapshot.recomendaciones or []}
        ids_disco = set(ids)
        ids |= {r.id for r in snapshot.recomendaciones_sistema or []}

        validas: list[PropuestaAgente] = []
        for cruda in crudas:
            try:
                propuesta = PropuestaAgente.model_validate(cruda)
            except ValidationError:
                continue
            if propuesta.recomendacion_id not in ids:
                continue
            # Cuarentena solo para archivos de disco; una de sistema no tiene ese plan.
            if propuesta.accion == "mover_a_cuarentena" and (
                propuesta.recomendacion_id not in ids_disco
            ):
                continue
            validas.append(propuesta)

        if crudas and not validas:
            return error("ninguna propuesta es válida para este snapshot")
        return RespuestaAgente(propuestas=sorted(validas, key=lambda p: p.orden))
    except Exception as e:  # noqa: BLE001 - contrato: nunca propagar
        return error(f"salida inesperada ({type(e).__name__})")
