"""AnalizarSistema con un SensorPort falso: razones por campo y forma report@1."""

from __future__ import annotations

from dataclasses import dataclass, field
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
from companion.contract.report_v1 import ReportV1, So

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
VENTANA_INSUFICIENTE = {"recomendaciones_sistema": "ventana_insuficiente"}


def _proceso(**cambios: object) -> LecturaProceso:
    base: dict[str, object] = {
        "pid": 10,
        "nombre": "chrome",
        "cpu_porcentaje": 5.0,
        "memoria_bytes": 1024,
        "create_time": datetime(2026, 12, 11, 9, 0, tzinfo=UTC),
    }
    base.update(cambios)
    return LecturaProceso(**base)  # type: ignore[arg-type]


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
        default_factory=lambda: LecturaProcesos(total=3, top=[_proceso()])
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


def _ejecutar(sensor: SensorFalso) -> ReportV1:
    return AnalizarSistema(sensor).ejecutar(MAQUINA, So.LINUX)


def test_cpu_sin_muestra_previa_queda_nulo_con_razon():
    sensor = SensorFalso(
        cpu_lectura=LecturaCpu(porcentaje=None, nucleos=8, razon="sin_muestra_previa")
    )

    informe = _ejecutar(sensor)

    assert informe.cpu is not None
    assert informe.cpu.porcentaje is None
    assert informe.no_disponible == {
        "cpu.porcentaje": "sin_muestra_previa",
        **VENTANA_INSUFICIENTE,
    }


def test_proceso_sin_memoria_por_acceso_denegado_solo_marca_ese_campo():
    sensor = SensorFalso(
        procesos_lectura=LecturaProcesos(
            total=3,
            top=[_proceso(memoria_bytes=None, razon_memoria="acceso_denegado")],
        )
    )

    informe = _ejecutar(sensor)

    assert informe.procesos is not None
    assert informe.procesos.top is not None
    assert informe.procesos.top[0].memoria_bytes is None
    assert informe.no_disponible["procesos.top[0].memoria_bytes"] == "acceso_denegado"
    assert informe.no_disponible == {
        "procesos.top[0].memoria_bytes": "acceso_denegado",
        **VENTANA_INSUFICIENTE,
    }


def test_todo_disponible_no_marca_nada_y_valida_como_report_v1():
    informe = _ejecutar(SensorFalso())

    # Primer snapshot: la ventana de CPU sostenida aún no tiene 600 s.
    assert informe.no_disponible == VENTANA_INSUFICIENTE
    assert informe.schema_ == "report@1"
    volcado = informe.model_dump(by_alias=True, mode="json")
    assert volcado["schema"] == "report@1"
    assert ReportV1.model_validate(volcado) == informe
