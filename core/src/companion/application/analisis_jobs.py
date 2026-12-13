"""Jobs de análisis en memoria: el POST devuelve un id y el cliente consulta por polling."""

from __future__ import annotations

import threading
from collections import OrderedDict
from dataclasses import dataclass, replace
from uuid import uuid4

from companion.contract.analisis_v1 import AnalisisV1
from companion.contract.api_v1 import EstadoJob
from companion.contract.liberacion_v1 import AnalisisLiberacionV1

MAX_JOBS = 50  # terminados conservados
MAX_PENDIENTES = 2


@dataclass(frozen=True)
class Job:
    id: str
    estado: EstadoJob = "pendiente"
    analisis: AnalisisV1 | AnalisisLiberacionV1 | None = None
    detalle: str | None = None


class AlmacenJobs:
    """Sin persistencia; máximo MAX_PENDIENTES en curso y MAX_JOBS terminados."""

    def __init__(
        self, maximo: int = MAX_JOBS, max_pendientes: int = MAX_PENDIENTES
    ) -> None:
        self._maximo = maximo
        self._max_pendientes = max_pendientes
        self._jobs: OrderedDict[str, Job] = OrderedDict()
        self._cancelaciones: dict[str, threading.Event] = {}
        self._lock = threading.Lock()

    def crear(self) -> str | None:
        """Id del job nuevo, o None si ya hay MAX_PENDIENTES en curso."""
        job = Job(id=str(uuid4()))
        with self._lock:
            if sum(j.estado == "pendiente" for j in self._jobs.values()) >= (
                self._max_pendientes
            ):
                return None
            self._jobs[job.id] = job
            self._cancelaciones[job.id] = threading.Event()
            # FIFO solo sobre terminados: un pendiente nunca se expulsa.
            terminados = [i for i, j in self._jobs.items() if j.estado != "pendiente"]
            for i in terminados[: max(0, len(terminados) - self._maximo)]:
                del self._jobs[i]
                self._cancelaciones.pop(i, None)
        return job.id

    def obtener(self, id_: str) -> Job | None:
        with self._lock:
            return self._jobs.get(id_)

    def evento_cancelacion(self, id_: str) -> threading.Event:
        with self._lock:
            return self._cancelaciones.setdefault(id_, threading.Event())

    def cancelar(self, id_: str) -> Job | None:
        """Marca cancelado un job pendiente y avisa a su hilo; devuelve el job actual."""
        with self._lock:
            job = self._jobs.get(id_)
            if job is None:
                return None
            if job.estado == "pendiente":
                job = replace(job, estado="cancelado")
                self._jobs[id_] = job
                self._cancelaciones[id_].set()
            return job

    def terminar(
        self,
        id_: str,
        estado: EstadoJob,
        analisis: AnalisisV1 | AnalisisLiberacionV1 | None = None,
        detalle: str | None = None,
    ) -> None:
        with self._lock:
            job = self._jobs.get(id_)
            # Un job ya terminado (p. ej. cancelado) no se sobrescribe.
            if job is not None and job.estado == "pendiente":
                self._jobs[id_] = replace(
                    job, estado=estado, analisis=analisis, detalle=detalle
                )
