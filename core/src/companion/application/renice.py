"""Caso de uso: bajar la prioridad de un proceso recomendado, con aprobación ya dada."""

from __future__ import annotations

from datetime import UTC, datetime

from companion.application.cerrar_proceso import auditar
from companion.application.errores import ErrorAplicacion
from companion.application.ports import AuditPort, ProcessPriorityPort
from companion.contract.api_v1 import CodigoError, ReniceSalida
from companion.contract.liberacion_v1 import (
    AnalisisProceso,
    EntradaAuditoria,
    Recurso,
    ReniceLiberacionSalida,
)
from companion.contract.report_v1 import Accion, Metrica, RecomendacionSistema

# Solo se sube el nice (menos prioridad); nunca se pide más prioridad.
NICE_RENICE = 10


class ReniceProceso:
    def __init__(
        self,
        recomendaciones: dict[str, RecomendacionSistema],
        prioridad: ProcessPriorityPort,
        auditoria: AuditPort | None = None,
    ) -> None:
        self._recomendaciones = recomendaciones
        self._prioridad = prioridad
        self._auditoria = auditoria

    def ejecutar(self, id_recomendacion: str) -> ReniceSalida:
        rec = self._recomendaciones.get(id_recomendacion)
        if rec is None or rec.accion != Accion.RENICE or rec.proceso is None:
            raise ErrorAplicacion(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                "La recomendación de renice ya no está vigente",
                {"id_recomendacion": id_recomendacion},
            )
        proceso = rec.proceso

        def anotar(resultado: str, anterior: int | None, nuevo: int | None) -> None:
            ram = rec.metrica in (Metrica.USS_BYTES, Metrica.RAM_PORCENTAJE)
            auditar(
                self._auditoria,
                EntradaAuditoria(
                    fecha=datetime.now(UTC),
                    recurso="ram" if ram else "cpu",
                    pid=proceso.pid,
                    nombre=proceso.nombre,
                    accion="renice",
                    prioridad_anterior=anterior,
                    prioridad_nueva=nuevo,
                    dependientes=None,
                    riesgo=rec.riesgo,
                    resultado=resultado,
                ),
            )

        try:
            r = self._prioridad.renice(proceso.pid, proceso.create_time, NICE_RENICE)
        except ErrorAplicacion as e:
            anotar(f"rechazado:{e.codigo.value}", None, None)
            raise
        anotar("ok", r.nice_anterior, r.nice_nuevo)
        return ReniceSalida(
            id_recomendacion=id_recomendacion,
            pid=rec.proceso.pid,
            nice_anterior=r.nice_anterior,
            nice_nuevo=r.nice_nuevo,
        )


class ReniceLiberacion:
    """Baja la prioridad de un proceso de un análisis de liberación vigente."""

    def __init__(
        self, prioridad: ProcessPriorityPort, auditoria: AuditPort | None = None
    ) -> None:
        self._prioridad = prioridad
        self._auditoria = auditoria

    def ejecutar(
        self, recurso: Recurso, proceso: AnalisisProceso
    ) -> ReniceLiberacionSalida:
        def anotar(resultado: str, anterior: int | None, nuevo: int | None) -> None:
            auditar(
                self._auditoria,
                EntradaAuditoria(
                    fecha=datetime.now(UTC),
                    recurso=recurso,
                    pid=proceso.pid,
                    nombre=proceso.nombre,
                    accion="renice",
                    prioridad_anterior=anterior,
                    prioridad_nueva=nuevo,
                    dependientes=proceso.dependientes,
                    riesgo=proceso.riesgo,
                    resultado=resultado,
                ),
            )

        try:
            r = self._prioridad.renice(proceso.pid, proceso.create_time, NICE_RENICE)
        except ErrorAplicacion as e:
            anotar(f"rechazado:{e.codigo.value}", None, None)
            raise
        anotar("ok", r.nice_anterior, r.nice_nuevo)
        return ReniceLiberacionSalida(
            pid=proceso.pid,
            nombre=proceso.nombre,
            nice_anterior=r.nice_anterior,
            nice_nuevo=r.nice_nuevo,
        )
