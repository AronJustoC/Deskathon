"""Lectura en vivo: sensores solamente, sin recomendaciones ni cuarentena."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import UTC, datetime
from uuid import UUID

from companion.application.analizar_sistema import analizar_en_vivo
from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
)
from companion.contract.report_v1 import ReportV1, So

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")


@dataclass
class SensorFalso:
    cpu_lectura: LecturaCpu = field(
        default_factory=lambda: LecturaCpu(porcentaje=23.5, nucleos=8)
    )
    ram_lectura: LecturaRam = field(
        default_factory=lambda: LecturaRam(usado_bytes=9_000, total_bytes=16_000)
    )
    disco_lectura: LecturaDisco = field(
        default_factory=lambda: LecturaDisco(
            libre_bytes=120_000, total_bytes=512_000, punto_montaje="/"
        )
    )
    procesos_lectura: LecturaProcesos = field(
        default_factory=lambda: LecturaProcesos(
            total=1,
            top=[
                LecturaProceso(
                    pid=10,
                    nombre="chrome",
                    cpu_porcentaje=5.0,
                    memoria_bytes=1024,
                    create_time=datetime(2026, 12, 11, 9, 0, tzinfo=UTC),
                )
            ],
        )
    )

    def procesos_detalle(self):
        return []

    def swap(self):
        return None

    def psi(self):
        return None

    def zram(self):
        return []

    def cpu(self) -> LecturaCpu:
        return self.cpu_lectura

    def ram(self) -> LecturaRam:
        return self.ram_lectura

    def disco(self) -> LecturaDisco:
        return self.disco_lectura

    def procesos_top(self, n: int) -> LecturaProcesos:
        return self.procesos_lectura


def test_analizar_en_vivo_devuelve_solo_sensores_y_valida_report_v1() -> None:
    sensor = SensorFalso()

    reporte = analizar_en_vivo(sensor, MAQUINA, So.LINUX)

    assert reporte.recomendaciones is None
    assert reporte.cuarentena is None
    assert reporte.no_disponible["recomendaciones"] == "solo_en_snapshot"
    assert reporte.no_disponible["cuarentena"] == "solo_en_snapshot"
    assert reporte.cpu.porcentaje == sensor.cpu_lectura.porcentaje
    assert ReportV1.model_validate(reporte.model_dump(by_alias=True))
