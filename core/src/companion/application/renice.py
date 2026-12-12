"""Caso de uso: bajar la prioridad de un proceso recomendado, con aprobación ya dada."""

from __future__ import annotations

from companion.application.errores import ErrorAplicacion
from companion.application.ports import ProcessPriorityPort
from companion.contract.api_v1 import CodigoError, ReniceSalida
from companion.contract.report_v1 import Accion, RecomendacionSistema

# Solo se sube el nice (menos prioridad); nunca se pide más prioridad.
NICE_RENICE = 10


class ReniceProceso:
    def __init__(
        self,
        recomendaciones: dict[str, RecomendacionSistema],
        prioridad: ProcessPriorityPort,
    ) -> None:
        self._recomendaciones = recomendaciones
        self._prioridad = prioridad

    def ejecutar(self, id_recomendacion: str) -> ReniceSalida:
        rec = self._recomendaciones.get(id_recomendacion)
        if rec is None or rec.accion != Accion.RENICE or rec.proceso is None:
            raise ErrorAplicacion(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                "La recomendación de renice ya no está vigente",
                {"id_recomendacion": id_recomendacion},
            )
        r = self._prioridad.renice(
            rec.proceso.pid, rec.proceso.create_time, NICE_RENICE
        )
        return ReniceSalida(
            id_recomendacion=id_recomendacion,
            pid=rec.proceso.pid,
            nice_anterior=r.nice_anterior,
            nice_nuevo=r.nice_nuevo,
        )
