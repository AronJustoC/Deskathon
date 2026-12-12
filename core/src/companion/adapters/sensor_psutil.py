"""Adaptador psutil de SensorPort. Nunca lanza hacia afuera: lo no disponible es None + razón."""

from __future__ import annotations

import threading
from datetime import UTC, datetime

import psutil

from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
)

_DENEGADO = "acceso_denegado"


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
