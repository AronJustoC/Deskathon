"""CPU sostenida en AnalizarSistema: ventana por (pid, create_time) con reloj falso."""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from companion.application.analizar_sistema import AnalizarSistema
from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
)
from companion.contract.report_v1 import Accion, So, TipoSistema

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
CT_A = datetime(2026, 1, 1, tzinfo=UTC)
CT_B = datetime(2026, 1, 2, tzinfo=UTC)


class SensorCpu:
    def __init__(self) -> None:
        self.cpu_proc = 95.0
        self.create_time = CT_A

    def procesos_top(self, n: int) -> LecturaProcesos:
        p = LecturaProceso(7, "ffmpeg", self.cpu_proc, 1, self.create_time)
        return LecturaProcesos(1, [p])

    def cpu(self) -> LecturaCpu:
        return LecturaCpu(10.0, 4)

    def ram(self) -> LecturaRam:
        return LecturaRam(1, 2)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(1, 2, "/")


class Reloj:
    def __init__(self) -> None:
        self.t = 0.0

    def __call__(self) -> float:
        return self.t


def _corre(sensor: SensorCpu, reloj: Reloj, hasta: float, paso: float = 2.0):
    # 2 s = cadencia del stream; muestras más espaciadas reinician la racha.
    analizador = AnalizarSistema(sensor, reloj=reloj)  # type: ignore[arg-type]
    informe = analizador.ejecutar(MAQUINA, So.LINUX)
    while reloj.t < hasta:
        reloj.t += paso
        informe = analizador.ejecutar(MAQUINA, So.LINUX)
    return analizador, informe


def test_cobertura_insuficiente():
    _, informe = _corre(SensorCpu(), Reloj(), hasta=590)
    assert informe.recomendaciones_sistema is None
    assert informe.no_disponible["recomendaciones_sistema"] == "ventana_insuficiente"


def test_ventana_completa_emite_renice():
    _, informe = _corre(SensorCpu(), Reloj(), hasta=600)
    assert "recomendaciones_sistema" not in informe.no_disponible
    (rec,) = informe.recomendaciones_sistema or []
    assert rec.tipo == TipoSistema.CPU_SOSTENIDA
    assert rec.accion == Accion.RENICE
    assert rec.ventana_s == 600


def test_pid_reutilizado_no_mezcla():
    sensor, reloj = SensorCpu(), Reloj()
    analizador, _ = _corre(sensor, reloj, hasta=600)
    sensor.create_time = CT_B  # mismo pid 7, otro proceso
    reloj.t += 10
    informe = analizador.ejecutar(MAQUINA, So.LINUX)
    assert informe.recomendaciones_sistema is None
    assert informe.no_disponible["recomendaciones_sistema"] == "ventana_insuficiente"


def test_muestra_baja_en_la_ventana_no_emite():
    sensor, reloj = SensorCpu(), Reloj()
    analizador = AnalizarSistema(sensor, reloj=reloj)  # type: ignore[arg-type]
    for _ in range(61):
        sensor.cpu_proc = 40.0 if reloj.t == 300 else 95.0
        informe = analizador.ejecutar(MAQUINA, So.LINUX)
        reloj.t += 10
    assert not informe.recomendaciones_sistema
