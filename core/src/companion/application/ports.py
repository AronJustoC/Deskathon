"""Puerto de lectura del sistema. Sin dependencias del SO; campos del contrato report@1."""

from __future__ import annotations

import threading
from dataclasses import dataclass
from datetime import datetime
from typing import Literal, Protocol

from companion.contract.analisis_v1 import PropuestaAgente
from companion.contract.liberacion_v1 import Dependiente, EntradaAuditoria
from companion.contract.report_v1 import ReportV1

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


@dataclass(frozen=True)
class DetalleProceso:
    pid: int
    nombre: str
    memoria_bytes: int | None
    es_uss: bool  # False: memoria_bytes es RSS (fallback), no USS
    zombi: bool
    pid_padre: int | None  # solo se informa en zombis


@dataclass(frozen=True)
class LecturaSwap:
    usado_bytes: int
    total_bytes: int
    porcentaje: float


@dataclass(frozen=True)
class LecturaPsi:
    some_avg10: float | None
    some_avg60: float | None
    full_avg10: float | None
    full_avg60: float | None


@dataclass(frozen=True)
class DispositivoZram:
    nombre: str
    tamano_bytes: int


class SensorPort(Protocol):
    def cpu(self) -> LecturaCpu: ...

    def ram(self) -> LecturaRam: ...

    def disco(self) -> LecturaDisco: ...

    def procesos_top(self, n: int) -> LecturaProcesos: ...

    def procesos_detalle(self) -> list[DetalleProceso]: ...

    def swap(self) -> LecturaSwap | None: ...

    def psi(self) -> dict[str, LecturaPsi] | None: ...

    def zram(self) -> list[DispositivoZram]: ...


@dataclass(frozen=True)
class ResultadoRenice:
    nice_anterior: int
    nice_nuevo: int


class ProcessPriorityPort(Protocol):
    """Sube el nice (baja prioridad) de un proceso. Lanza ErrorAplicacion si no puede."""

    def renice(
        self, pid: int, create_time: datetime | None, nice_nuevo: int
    ) -> ResultadoRenice: ...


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

    def eliminar(self, id_cuarentena: str) -> int: ...

    def vaciar(self) -> tuple[int, int]: ...


@dataclass(frozen=True)
class RespuestaAgente:
    propuestas: list[PropuestaAgente]
    error: str | None = None


class AnalisisAgentePort(Protocol):
    def analizar(
        self, snapshot: ReportV1, cancelar: threading.Event | None = None
    ) -> RespuestaAgente: ...


@dataclass(frozen=True)
class CarpetaOcupada:
    nombre: str
    bytes: int


class OcupacionDiscoPort(Protocol):
    def top(self, home: str) -> tuple[list[CarpetaOcupada], bool] | None:
        """Carpetas más grandes del home (mayor a menor) e `incompleto`; None si falla."""
        ...


class ConsultaAgentePort(Protocol):
    """Envía un prompt libre al agente y devuelve su texto; lanza ErrorAgente si falla."""

    def consultar(
        self, prompt: str, cancelar: threading.Event | None = None
    ) -> str: ...


@dataclass(frozen=True)
class LecturaDependientes:
    dependientes: list[Dependiente] | None  # None: no verificable
    razon: str | None = None


class DependentsPort(Protocol):
    """Padre e hijos (recursivo) de un proceso. Nunca lanza: lo no legible es None + razón."""

    def dependientes(self, pid: int, create_time: datetime) -> LecturaDependientes: ...


@dataclass(frozen=True)
class ResultadoCierre:
    terminado: bool  # False: SIGTERM enviado pero el proceso sigue vivo tras la espera


class ProcessCloserPort(Protocol):
    """Envía SIGTERM y espera poco. Lanza ErrorAplicacion si no puede o no debe."""

    def cerrar(
        self, pid: int, create_time: datetime, espera_s: float
    ) -> ResultadoCierre: ...


class AuditPort(Protocol):
    def registrar(self, entrada: EntradaAuditoria) -> None: ...

    def ultimas(self, n: int) -> list[EntradaAuditoria]: ...
