"""POST /api/v1/renice: exige confirmación y actúa solo sobre recomendaciones vigentes."""

from __future__ import annotations

import threading
from datetime import UTC, datetime
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from companion.api.app import crear_app
from companion.application.errores import ErrorAplicacion
from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
    RespuestaAgente,
    ResultadoRenice,
)
from companion.contract.api_v1 import CodigoError, ErrorBody, ReniceSalida
from companion.contract.report_v1 import ReportV1

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
CT = datetime(2026, 1, 1, tzinfo=UTC)


class SensorCpu:
    def cpu(self) -> LecturaCpu:
        return LecturaCpu(10.0, 4)

    def ram(self) -> LecturaRam:
        return LecturaRam(1, 2)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(1, 2, "/")

    def procesos_top(self, n: int) -> LecturaProcesos:
        return LecturaProcesos(1, [LecturaProceso(4242, "ffmpeg", 95.0, 1, CT)])

    def procesos_detalle(self):
        return []

    def swap(self):
        return None

    def psi(self):
        return None

    def zram(self):
        return []


class PrioridadFalsa:
    def __init__(self, error: ErrorAplicacion | None = None) -> None:
        self.llamadas: list[tuple[int, datetime | None, int]] = []
        self.error = error

    def renice(
        self, pid: int, create_time: datetime | None, nice_nuevo: int
    ) -> ResultadoRenice:
        self.llamadas.append((pid, create_time, nice_nuevo))
        if self.error:
            raise self.error
        return ResultadoRenice(0, nice_nuevo)


def _cliente(prioridad: PrioridadFalsa | None) -> TestClient:
    return TestClient(
        crear_app(SensorCpu(), MAQUINA, prioridad=prioridad),
        base_url="http://127.0.0.1:8765",
    )  # type: ignore[arg-type]


def _id_renice(cliente: TestClient) -> str:
    informe = ReportV1.model_validate(cliente.get("/api/v1/snapshot").json())
    assert informe.recomendaciones_sistema
    return informe.recomendaciones_sistema[0].id


def test_con_confirmacion_cambia_prioridad_y_devuelve_nice_anterior():
    prioridad = PrioridadFalsa()
    cliente = _cliente(prioridad)
    rec_id = _id_renice(cliente)

    r = cliente.post(
        "/api/v1/renice", json={"id_recomendacion": rec_id, "confirmacion": True}
    )

    assert r.status_code == 200
    salida = ReniceSalida.model_validate(r.json())
    assert (salida.pid, salida.nice_anterior, salida.nice_nuevo) == (4242, 0, 10)
    assert prioridad.llamadas == [(4242, CT, 10)]


@pytest.mark.parametrize("extra", [{}, {"confirmacion": False}])
def test_sin_confirmacion_true_rechaza_400_y_no_actua(extra: dict[str, object]):
    prioridad = PrioridadFalsa()
    cliente = _cliente(prioridad)

    r = cliente.post(
        "/api/v1/renice", json={"id_recomendacion": _id_renice(cliente), **extra}
    )

    assert r.status_code == 400
    assert (
        ErrorBody.model_validate(r.json()).error.codigo
        is CodigoError.ACCION_NO_CONFIRMADA
    )
    assert prioridad.llamadas == []


def test_id_desconocido_o_sin_snapshot_da_404():
    prioridad = PrioridadFalsa()
    cliente = _cliente(prioridad)

    r = cliente.post(
        "/api/v1/renice", json={"id_recomendacion": "nope", "confirmacion": True}
    )

    assert r.status_code == 404
    assert prioridad.llamadas == []


def test_proceso_cambiado_da_409_sin_traceback():
    error = ErrorAplicacion(CodigoError.PROCESO_CAMBIADO, "pid reutilizado")
    cliente = _cliente(PrioridadFalsa(error))
    rec_id = _id_renice(cliente)

    r = cliente.post(
        "/api/v1/renice", json={"id_recomendacion": rec_id, "confirmacion": True}
    )

    assert r.status_code == 409
    codigo = ErrorBody.model_validate(r.json()).error.codigo
    assert codigo is CodigoError.PROCESO_CAMBIADO


def test_permiso_denegado_da_403():
    error = ErrorAplicacion(CodigoError.ACCESO_DENEGADO, "otro usuario")
    cliente = _cliente(PrioridadFalsa(error))
    rec_id = _id_renice(cliente)

    r = cliente.post(
        "/api/v1/renice", json={"id_recomendacion": rec_id, "confirmacion": True}
    )

    assert r.status_code == 403


def test_sin_servicio_configurado_da_501():
    cliente = _cliente(None)
    r = cliente.post(
        "/api/v1/renice", json={"id_recomendacion": "x", "confirmacion": True}
    )
    assert r.status_code == 501


def test_renice_acepta_id_del_snapshot_tomado_por_analisis():
    # Sin GET /snapshot previo: el id solo existe en el snapshot del análisis.
    vistos: list[ReportV1] = []
    hecho = threading.Event()

    class Agente:
        def analizar(
            self, snapshot: ReportV1, cancelar: object = None
        ) -> RespuestaAgente:
            vistos.append(snapshot)
            hecho.set()
            return RespuestaAgente(propuestas=[])

    cliente = TestClient(
        crear_app(
            SensorCpu(),
            MAQUINA,
            prioridad=PrioridadFalsa(),  # type: ignore[arg-type]
            registro={"falso": Agente},
        ),
        base_url="http://127.0.0.1:8765",
    )
    r = cliente.post(
        "/api/v1/analisis", json={"harness": "falso", "consentimiento": True}
    )
    assert r.status_code == 202
    assert hecho.wait(timeout=5)
    assert vistos[0].recomendaciones_sistema
    rec_id = vistos[0].recomendaciones_sistema[0].id

    r = cliente.post(
        "/api/v1/renice", json={"id_recomendacion": rec_id, "confirmacion": True}
    )

    assert r.status_code == 200
