"""Análisis de liberación (ADR 0014): prompt al agente y validación de su salida. Sin I/O propio."""

from __future__ import annotations

import json
import threading
from dataclasses import dataclass

from pydantic import ValidationError

from companion.application.analizar_con_agente import _extraer_json, ocultar_rutas
from companion.application.ports import (
    ConsultaAgentePort,
    DependentsPort,
    LecturaProceso,
)
from companion.contract.liberacion_v1 import (
    AnalisisLiberacionV1,
    AnalisisProceso,
    ExplicacionAgente,
    Recurso,
)

TOP_LIBERACION = 5


@dataclass(frozen=True)
class RespuestaLiberacion:
    analisis: AnalisisLiberacionV1 | None
    error: str | None = None


def candidatos_top(
    procesos: list[LecturaProceso] | None, recurso: Recurso
) -> list[LecturaProceso]:
    """Top 5 por el recurso; sin create_time no hay forma de revalidar, así que se excluyen."""

    def clave(p: LecturaProceso) -> float:
        valor = p.cpu_porcentaje if recurso == "cpu" else p.memoria_bytes
        return valor or 0

    validos = [p for p in procesos or [] if p.create_time is not None]
    return sorted(validos, key=clave, reverse=True)[:TOP_LIBERACION]


def construir_prompt(candidatos: list[LecturaProceso], recurso: Recurso) -> str:
    datos = json.dumps(
        [
            {
                "pid": p.pid,
                "nombre": p.nombre,
                "create_time": p.create_time.isoformat() if p.create_time else None,
                "cpu_porcentaje": p.cpu_porcentaje,
                "memoria_bytes": p.memoria_bytes,
            }
            for p in candidatos
        ],
        ensure_ascii=False,
    )
    prompt = (
        f"Eres un asistente de mantenimiento del sistema. Explica estos procesos, "
        f"los {len(candidatos)} que más {recurso.upper()} usan, para que una persona "
        "decida si bajar su prioridad o cerrarlos.\n"
        "Responde SOLO con JSON, sin texto adicional, con esta forma exacta:\n"
        '{"procesos":[{"pid":1,"create_time":"...","que_es":"...",'
        '"si_se_baja":"...","si_se_cierra":"...","riesgo":"bajo"}]}\n'
        "- pid y create_time: copia exacta de los de la lista; no inventes procesos.\n"
        "- que_es: qué es el proceso y para qué sirve. si_se_baja: qué pasa si se baja "
        "su prioridad. si_se_cierra: qué pasa si se cierra.\n"
        "- riesgo de cerrarlo: bajo, medio o alto.\n"
        "- Cada texto en español, máximo 400 caracteres.\n"
        "- No incluyas dependientes ni procesos hijos: se calculan aparte.\n"
        f"Procesos:\n{datos}"
    )
    return ocultar_rutas(prompt)


def validar_salida_liberacion(
    texto: str,
    candidatos: list[LecturaProceso],
    recurso: Recurso,
    harness: str,
    dependientes: DependentsPort,
) -> RespuestaLiberacion:
    """Nunca lanza. Descarta pid fuera del top o con create_time distinto; los
    dependientes salen siempre de psutil, nunca de la IA."""

    def error(msg: str) -> RespuestaLiberacion:
        return RespuestaLiberacion(None, f"{harness}: {msg}")

    try:
        datos = _extraer_json(texto)
        if datos is None:
            return error("la salida no contiene JSON válido")
        crudas = datos.get("procesos")
        if not isinstance(crudas, list):
            return error("falta la lista 'procesos'")

        por_pid = {p.pid: p for p in candidatos}
        explicaciones: dict[int, ExplicacionAgente] = {}
        for cruda in crudas:
            try:
                e = ExplicacionAgente.model_validate(cruda)
            except ValidationError:
                continue
            cand = por_pid.get(e.pid)
            if cand is None or cand.create_time != e.create_time:
                continue
            explicaciones.setdefault(e.pid, e)

        procesos: list[AnalisisProceso] = []
        for cand in candidatos:  # orden por recurso, no el del agente
            e = explicaciones.get(cand.pid)
            if e is None or cand.create_time is None:
                continue
            procesos.append(
                AnalisisProceso(
                    pid=cand.pid,
                    nombre=cand.nombre,
                    create_time=cand.create_time,
                    cpu_porcentaje=cand.cpu_porcentaje,
                    memoria_bytes=cand.memoria_bytes,
                    que_es=e.que_es,
                    si_se_baja=e.si_se_baja,
                    si_se_cierra=e.si_se_cierra,
                    riesgo=e.riesgo,
                    dependientes=dependientes.dependientes(
                        cand.pid, cand.create_time
                    ).dependientes,
                )
            )
        if not procesos:
            return error("ninguna explicación es válida para este top")
        return RespuestaLiberacion(
            AnalisisLiberacionV1(
                schema="liberacion@1",
                recurso=recurso,
                harness=harness,
                procesos=procesos,
            )
        )
    except Exception as e:  # noqa: BLE001 - contrato: nunca propagar
        return error(f"salida inesperada ({type(e).__name__})")


def analizar_liberacion(
    agente: ConsultaAgentePort,
    candidatos: list[LecturaProceso],
    recurso: Recurso,
    harness: str,
    dependientes: DependentsPort,
    cancelar: threading.Event | None = None,
) -> RespuestaLiberacion:
    if not candidatos:
        return RespuestaLiberacion(None, "no hay procesos que analizar")
    try:
        texto = agente.consultar(construir_prompt(candidatos, recurso), cancelar)
    except Exception as e:  # noqa: BLE001 - ErrorAgente vive en adapters; su texto es mostrable
        return RespuestaLiberacion(None, str(e) or type(e).__name__)
    return validar_salida_liberacion(texto, candidatos, recurso, harness, dependientes)
