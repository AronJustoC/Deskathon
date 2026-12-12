"""Puerto de lectura del sistema. Sin dependencias del SO; campos del contrato report@1."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Literal, Protocol

OrigenCandidato = Literal["cache", "descargas"]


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


@dataclass(frozen=True)
class Candidato:
    ruta: str
    tamano_bytes: int
    es_dir: bool
    origen: OrigenCandidato
    nombre: str


@dataclass(frozen=True)
class LecturaCandidatos:
    candidatos: list[Candidato]
    raices_escaneadas: tuple[str, ...] = ()
    incompleto: bool = False
    razon: str | None = None


class DirectoryScannerPort(Protocol):
    def candidatos(self, timeout_s: float = 5.0) -> LecturaCandidatos: ...

    def medir(self, ruta: str) -> int | None: ...


class PathResolverPort(Protocol):
    def resolver(self, ruta: str) -> str: ...

    def es_repo_git(self, ruta_resuelta: str) -> bool: ...

    def es_bd(self, ruta_resuelta: str) -> bool: ...


@dataclass(frozen=True)
class ProcesoAbiertoInfo:
    pid: int
    nombre: str


@dataclass(frozen=True)
class LecturaConsecuencias:
    procesos: list[ProcesoAbiertoInfo] | None
    razon: str | None = None


class ProcessInspectorPort(Protocol):
    def abiertos(self, rutas: list[str]) -> dict[str, LecturaConsecuencias]: ...


@dataclass(frozen=True)
class EntradaCuarentena:
    id_cuarentena: str
    ruta_original: str
    tamano_bytes: int
    movido_en: datetime


class QuarantinePort(Protocol):
    def raiz(self) -> str: ...

    def destino(self, plan_id: str, rec_id: str) -> str: ...

    def mover(self, origen: str, destino: str) -> EntradaCuarentena: ...

    def restaurar(self, id_cuarentena: str) -> str: ...

    def listar(self) -> list[EntradaCuarentena]: ...
