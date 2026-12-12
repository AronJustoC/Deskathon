"""Puerto de lectura del sistema. Sin dependencias del SO; campos del contrato report@1."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Protocol


@dataclass(frozen=True)
class LecturaCpu:
    porcentaje: float | None
    nucleos: int | None
    razon: str | None = None


@dataclass(frozen=True)
class LecturaRam:
    usado_bytes: int | None
    total_bytes: int | None
    razon: str | None = None


@dataclass(frozen=True)
class LecturaDisco:
    libre_bytes: int | None
    total_bytes: int | None
    punto_montaje: str | None
    razon: str | None = None


@dataclass(frozen=True)
class LecturaProceso:
    pid: int
    nombre: str
    cpu_porcentaje: float | None
    memoria_bytes: int | None
    create_time: datetime | None
    razon_cpu: str | None = None
    razon_memoria: str | None = None
    razon_create_time: str | None = None


@dataclass(frozen=True)
class LecturaProcesos:
    total: int | None
    top: list[LecturaProceso] | None
    razon: str | None = None


class SensorPort(Protocol):
    def cpu(self) -> LecturaCpu: ...

    def ram(self) -> LecturaRam: ...

    def disco(self) -> LecturaDisco: ...

    def procesos_top(self, n: int) -> LecturaProcesos: ...
