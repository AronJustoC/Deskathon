"""Cambia el nice de un proceso con psutil, solo si es seguro hacerlo."""

from __future__ import annotations

import os
from datetime import UTC, datetime

import psutil

from companion.application.errores import ErrorAplicacion
from companion.application.ports import ResultadoRenice
from companion.contract.api_v1 import CodigoError


def _denegado(motivo: str) -> ErrorAplicacion:
    return ErrorAplicacion(CodigoError.ACCESO_DENEGADO, motivo)


class PsutilPrioridad:
    def renice(
        self, pid: int, create_time: datetime | None, nice_nuevo: int
    ) -> ResultadoRenice:
        if nice_nuevo < 1:
            raise ValueError("solo se permite bajar prioridad (nice > 0)")
        uid = os.getuid()
        if uid == 0 or pid <= 1 or pid == os.getpid():
            raise _denegado("Ese proceso no se puede modificar")
        if create_time is None:
            raise ErrorAplicacion(
                CodigoError.PROCESO_CAMBIADO,
                "No se puede confirmar que sea el mismo proceso",
            )
        try:
            proc = psutil.Process(pid)
            if datetime.fromtimestamp(proc.create_time(), tz=UTC) != create_time:
                raise ErrorAplicacion(
                    CodigoError.PROCESO_CAMBIADO,
                    "El proceso ya no es el mismo que se recomendó",
                )
            # Real, efectivo y guardado: un setuid no debe pasar por el filtro.
            if any(u != uid for u in proc.uids()):
                raise _denegado("El proceso pertenece a otro usuario")
            anterior = proc.nice()
            if anterior >= nice_nuevo:
                return ResultadoRenice(anterior, anterior)  # nunca bajar el nice
            # ponytail: ventana mínima entre verificar y cambiar; sin pidfd por ahora
            proc.nice(nice_nuevo)
            return ResultadoRenice(anterior, nice_nuevo)
        except psutil.NoSuchProcess:
            raise ErrorAplicacion(
                CodigoError.PROCESO_NO_ENCONTRADO, "El proceso ya no existe"
            ) from None
        except psutil.AccessDenied:
            raise _denegado("No hay permiso para cambiar ese proceso") from None
