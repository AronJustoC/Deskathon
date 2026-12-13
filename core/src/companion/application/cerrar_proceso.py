"""Caso de uso: cerrar un proceso analizado (SIGTERM), con auditoría. Sin deshacer."""

from __future__ import annotations

from collections.abc import Callable
from datetime import UTC, datetime

from companion.application.errores import ErrorAplicacion
from companion.application.ports import AuditPort, ProcessCloserPort
from companion.contract.liberacion_v1 import (
    AnalisisProceso,
    CerrarSalida,
    EntradaAuditoria,
    Recurso,
)

ESPERA_SIGTERM_S = 3.0


def auditar(auditoria: AuditPort | None, entrada: EntradaAuditoria) -> None:
    if auditoria is None:
        return
    try:
        auditoria.registrar(entrada)
    except OSError:
        # ponytail: un disco lleno no debe ocultar el resultado de una acción ya hecha
        pass


class CerrarProceso:
    def __init__(
        self,
        cierre: ProcessCloserPort,
        auditoria: AuditPort | None = None,
        ahora: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        self._cierre = cierre
        self._auditoria = auditoria
        self._ahora = ahora

    def ejecutar(self, recurso: Recurso, proceso: AnalisisProceso) -> CerrarSalida:
        def anotar(resultado: str) -> None:
            auditar(
                self._auditoria,
                EntradaAuditoria(
                    fecha=self._ahora(),
                    recurso=recurso,
                    pid=proceso.pid,
                    nombre=proceso.nombre,
                    accion="cerrar_proceso",
                    prioridad_anterior=None,
                    prioridad_nueva=None,
                    dependientes=proceso.dependientes,
                    riesgo=proceso.riesgo,
                    resultado=resultado,
                ),
            )

        try:
            r = self._cierre.cerrar(proceso.pid, proceso.create_time, ESPERA_SIGTERM_S)
        except ErrorAplicacion as e:
            anotar(f"rechazado:{e.codigo.value}")
            raise
        anotar("terminado" if r.terminado else "sigue_activo")
        return CerrarSalida(
            pid=proceso.pid,
            nombre=proceso.nombre,
            senal="SIGTERM",
            terminado=r.terminado,
        )
