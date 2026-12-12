"""Jobs de análisis en memoria: el POST devuelve un id y el cliente consulta por polling."""

from __future__ import annotations

import threading
from collections import OrderedDict
from dataclasses import dataclass, replace
from uuid import uuid4

from companion.contract.analisis_v1 import AnalisisV1

MAX_JOBS = 50


@dataclass(frozen=True)
class Job:
    id: str
    estado: str = "pendiente"  # pendiente | listo | error
    analisis: AnalisisV1 | None = None
    detalle: str | None = None


class AlmacenJobs:
    """Sin persistencia; conserva solo los últimos MAX_JOBS."""

    def __init__(self, maximo: int = MAX_JOBS) -> None:
        self._maximo = maximo
        self._jobs: OrderedDict[str, Job] = OrderedDict()
        self._lock = threading.Lock()

    def crear(self) -> str:
        job = Job(id=str(uuid4()))
        with self._lock:
            self._jobs[job.id] = job
            while len(self._jobs) > self._maximo:
                self._jobs.popitem(last=False)
        return job.id

    def obtener(self, id_: str) -> Job | None:
        with self._lock:
            return self._jobs.get(id_)

    def terminar(
        self,
        id_: str,
        estado: str,
        analisis: AnalisisV1 | None = None,
        detalle: str | None = None,
    ) -> None:
        with self._lock:
            job = self._jobs.get(id_)
            if job is not None:  # pudo expulsarlo la limpieza
                self._jobs[id_] = replace(
                    job, estado=estado, analisis=analisis, detalle=detalle
                )
