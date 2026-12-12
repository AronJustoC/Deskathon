"""GET /api/v1/snapshot con un SensorPort falso (sin psutil)."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import UTC, datetime
from uuid import UUID

from fastapi.testclient import TestClient

from companion.api.app import crear_app
from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
)
from companion.contract.report_v1 import ReportV1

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


def _cliente() -> TestClient:
    return TestClient(
        crear_app(SensorFalso(), MAQUINA), base_url="http://127.0.0.1:8765"
    )


def test_snapshot_responde_200_y_valida_report_v1() -> None:
    resp = _cliente().get("/api/v1/snapshot")
    assert resp.status_code == 200
    reporte = ReportV1.model_validate(resp.json())
    assert reporte.schema_ == "report@1"
    assert reporte.machine_id == MAQUINA


def test_ruta_inexistente_responde_404() -> None:
    assert _cliente().get("/no-existe").status_code == 404


def test_snapshot_serializa_schema_por_alias() -> None:
    cuerpo = _cliente().get("/api/v1/snapshot").json()
    assert "schema" in cuerpo
    assert "schema_" not in cuerpo
