"""Adaptador psutil de SensorPort. Nunca lanza hacia afuera: lo no disponible es None + razón."""

from __future__ import annotations

import threading
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

import psutil

from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
)

_DENEGADO = "acceso_denegado"

# Rutas Linux; los tests las reemplazan con monkeypatch.
_PSI_DIR = Path("/proc/pressure")
_SYS_BLOCK = Path("/sys/block")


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


def _parsea_psi(texto: str) -> LecturaPsi:
    vals: dict[tuple[str, str], float] = {}
    for linea in texto.splitlines():
        partes = linea.split()
        if not partes or partes[0] not in ("some", "full"):
            continue
        for campo in partes[1:]:
            clave, _, valor = campo.partition("=")
            if clave in ("avg10", "avg60"):
                vals[(partes[0], clave)] = float(valor)
    return LecturaPsi(
        vals.get(("some", "avg10")),
        vals.get(("some", "avg60")),
        vals.get(("full", "avg10")),
        vals.get(("full", "avg60")),
    )


class PsutilSensor:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._cpu_primed = False
        self._procs: dict[int, psutil.Process] = {}
        try:
            psutil.cpu_percent(interval=None)  # cebado, valor descartado
            self._cpu_primed = True
        except (psutil.Error, OSError):
            pass

    def cpu(self) -> LecturaCpu:
        with self._lock:
            try:
                nucleos = psutil.cpu_count(logical=True)
                pct = psutil.cpu_percent(interval=None)
                if nucleos is None:
                    return LecturaCpu(None, None, "no_disponible")
                if not self._cpu_primed:
                    # La primera llamada devuelve 0.0 sin significado: se descarta.
                    self._cpu_primed = True
                    return LecturaCpu(None, nucleos, "sin_muestra_previa")
                return LecturaCpu(pct, nucleos)
            except psutil.AccessDenied:
                return LecturaCpu(None, None, _DENEGADO)
            except (psutil.Error, OSError):
                return LecturaCpu(None, None, "no_disponible")

    def ram(self) -> LecturaRam:
        try:
            m = psutil.virtual_memory()
            return LecturaRam(m.total - m.available, m.total)
        except psutil.AccessDenied:
            return LecturaRam(None, None, _DENEGADO)
        except (psutil.Error, OSError):
            return LecturaRam(None, None, "no_disponible")

    def disco(self) -> LecturaDisco:
        punto = "/"
        try:
            d = psutil.disk_usage(punto)
            return LecturaDisco(d.free, d.total, punto)
        except psutil.AccessDenied:
            return LecturaDisco(None, None, punto, _DENEGADO)
        except (psutil.Error, OSError):
            return LecturaDisco(None, None, punto, "no_disponible")

    def procesos_detalle(self) -> list[DetalleProceso]:
        """USS (o RSS como fallback) y zombis por proceso. Lo ilegible se omite."""
        salida: list[DetalleProceso] = []
        try:
            procesos = list(psutil.process_iter())
        except (psutil.Error, OSError):
            return salida
        for p in procesos:
            try:
                with p.oneshot():
                    nombre = p.name()
                    if p.status() == psutil.STATUS_ZOMBIE:
                        salida.append(
                            DetalleProceso(p.pid, nombre, None, False, True, p.ppid())
                        )
                        continue
                    try:
                        mem, es_uss = p.memory_full_info().uss, True
                    except (AttributeError, NotImplementedError, psutil.AccessDenied):
                        mem, es_uss = p.memory_info().rss, False
                salida.append(DetalleProceso(p.pid, nombre, mem, es_uss, False, None))
            except (psutil.Error, OSError):
                continue  # AccessDenied / NoSuchProcess: se omite solo este proceso
        return salida

    def swap(self) -> LecturaSwap | None:
        try:
            s = psutil.swap_memory()
            return LecturaSwap(s.used, s.total, s.percent)
        except (psutil.Error, OSError):
            return None

    def psi(self) -> dict[str, LecturaPsi] | None:
        """PSI de Linux ('memoria', 'cpu'). None si /proc/pressure no existe."""
        res: dict[str, LecturaPsi] = {}
        for clave, archivo in (("memoria", "memory"), ("cpu", "cpu")):
            try:
                res[clave] = _parsea_psi((_PSI_DIR / archivo).read_text())
            except (OSError, ValueError):
                continue
        return res or None

    def zram(self) -> list[DispositivoZram]:
        """Dispositivos zram con tamaño > 0. Lista vacía fuera de Linux o sin zram."""
        salida: list[DispositivoZram] = []
        try:
            dirs = sorted(_SYS_BLOCK.glob("zram*"))
        except OSError:
            return salida
        for d in dirs:
            try:
                tam = int((d / "disksize").read_text().strip())
            except (OSError, ValueError):
                continue
            if tam > 0:
                salida.append(DispositivoZram(d.name, tam))
        return salida

    def procesos_top(self, n: int) -> LecturaProcesos:
        with self._lock:
            try:
                vivos: dict[int, psutil.Process] = {}
                lecturas: list[LecturaProceso] = []
                total = 0
                for p in psutil.process_iter():
                    total += 1
                    # Se reutiliza la instancia solo si es el mismo proceso (pid + create_time).
                    cached = self._procs.get(p.pid)
                    reutiliza = cached is not None and cached == p
                    if reutiliza:
                        p = cached
                    vivos[p.pid] = p
                    try:
                        with p.oneshot():
                            nombre = p.name()
                            cpu, r_cpu = None, None
                            if not reutiliza:
                                r_cpu = "sin_muestra_previa"
                                try:
                                    p.cpu_percent(
                                        interval=None
                                    )  # cebado, valor descartado
                                except psutil.AccessDenied:
                                    r_cpu = _DENEGADO
                            else:
                                try:
                                    cpu = p.cpu_percent(interval=None)
                                except psutil.AccessDenied:
                                    r_cpu = _DENEGADO
                            mem, r_mem = None, None
                            try:
                                mem = p.memory_info().rss
                            except psutil.AccessDenied:
                                r_mem = _DENEGADO
                            ct, r_ct = None, None
                            try:
                                ct = datetime.fromtimestamp(p.create_time(), tz=UTC)
                            except psutil.AccessDenied:
                                r_ct = _DENEGADO
                        lecturas.append(
                            LecturaProceso(
                                p.pid, nombre, cpu, mem, ct, r_cpu, r_mem, r_ct
                            )
                        )
                    except psutil.NoSuchProcess:
                        vivos.pop(p.pid, None)
                    except psutil.AccessDenied:
                        continue
                self._procs = vivos
                lecturas.sort(key=lambda x: x.memoria_bytes or 0, reverse=True)
                return LecturaProcesos(total, lecturas[: max(n, 0)])
            except (psutil.Error, OSError):
                return LecturaProcesos(None, None, "no_disponible")
