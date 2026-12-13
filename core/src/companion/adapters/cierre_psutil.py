"""Cierra un proceso con SIGTERM, solo si es seguro hacerlo. Sin SIGKILL en esta versión."""

from __future__ import annotations

import os
from datetime import UTC, datetime

import psutil

from companion.application.errores import ErrorAplicacion
from companion.application.ports import ResultadoCierre
from companion.contract.api_v1 import CodigoError


def _denegado(motivo: str) -> ErrorAplicacion:
    return ErrorAplicacion(CodigoError.ACCESO_DENEGADO, motivo)


def _pids_protegidos() -> set[int]:
    """Núcleo, su árbol de hijos y sus ancestros (lanzador, terminal): cerrarlos lo mata."""
    yo = psutil.Process(os.getpid())
    protegidos = {yo.pid, 1}
    protegidos.update(h.pid for h in yo.children(recursive=True))
    protegidos.update(a.pid for a in yo.parents())
    return protegidos


class PsutilCierre:
    def cerrar(
        self, pid: int, create_time: datetime, espera_s: float
    ) -> ResultadoCierre:
        uid = os.getuid()
        if uid == 0 or pid <= 1:
            raise _denegado("Ese proceso no se puede cerrar")
        try:
            if pid in _pids_protegidos():
                raise _denegado("Ese proceso pertenece al propio núcleo")
            proc = psutil.Process(pid)
            if datetime.fromtimestamp(proc.create_time(), tz=UTC) != create_time:
                raise ErrorAplicacion(
                    CodigoError.PROCESO_CAMBIADO,
                    "El proceso ya no es el mismo que se analizó",
                )
            # Real, efectivo y guardado: un setuid no debe pasar por el filtro.
            if any(u != uid for u in proc.uids()):
                raise _denegado("El proceso pertenece a otro usuario")
            # ponytail: ventana mínima entre verificar y señalar; sin pidfd por ahora
            proc.terminate()
            try:
                proc.wait(timeout=espera_s)
            except psutil.TimeoutExpired:
                return ResultadoCierre(terminado=False)
            return ResultadoCierre(terminado=True)
        except psutil.NoSuchProcess:
            raise ErrorAplicacion(
                CodigoError.PROCESO_NO_ENCONTRADO, "El proceso ya no existe"
            ) from None
        except psutil.AccessDenied:
            raise _denegado("No hay permiso para cerrar ese proceso") from None
