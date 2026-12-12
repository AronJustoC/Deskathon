"""Flujo HTTP de recomendaciones y cuarentena con archivos temporales reales."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from uuid import UUID

from fastapi.testclient import TestClient

from companion.adapters.cuarentena_fs import FsQuarantine
from companion.adapters.fs_escaner import FsPathResolver
from companion.api.app import crear_app
from companion.application.ports import (
    Candidato,
    LecturaCandidatos,
    LecturaConsecuencias,
    LecturaCpu,
    LecturaDisco,
    LecturaProcesos,
    LecturaRam,
)
from companion.contract.api_v1 import (
    ApplySalida,
    ErrorBody,
    PlanSalida,
    QuarantineSalida,
    RestoreSalida,
)
from companion.contract.report_v1 import ReportV1

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
CONTENIDO = b"archivo de prueba " * 80_000
TAMANO_RECOMENDABLE = 524_288_000


@dataclass
class SensorFalso:
    def procesos_detalle(self):
        return []

    def swap(self):
        return None

    def psi(self):
        return None

    def zram(self):
        return []

    def cpu(self) -> LecturaCpu:
        return LecturaCpu(23.5, 8)

    def ram(self) -> LecturaRam:
        return LecturaRam(9_000, 16_000)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(120_000, 512_000, "/")

    def procesos_top(self, n: int) -> LecturaProcesos:
        return LecturaProcesos(0, [])


class EscanerFalso:
    def __init__(self, ruta: Path) -> None:
        self.ruta = ruta

    def candidatos(self, timeout_s: float = 5.0) -> LecturaCandidatos:
        return LecturaCandidatos(
            [
                Candidato(
                    str(self.ruta),
                    TAMANO_RECOMENDABLE,
                    False,
                    "descargas",
                    self.ruta.name,
                )
            ],
            (str(self.ruta.parent),),
        )

    def medir(self, ruta: str) -> int | None:
        try:
            return Path(ruta).stat().st_size
        except OSError:
            return None


@dataclass
class InspectorFalso:
    def abiertos(self, rutas: list[str]) -> dict[str, LecturaConsecuencias]:
        return {ruta: LecturaConsecuencias([]) for ruta in rutas}


def _cliente(tmp_path: Path, archivo: Path) -> TestClient:
    return TestClient(
        crear_app(
            SensorFalso(),
            MAQUINA,
            EscanerFalso(archivo),
            FsPathResolver(),
            InspectorFalso(),
            FsQuarantine(tmp_path / "cuarentena"),
            home=str(tmp_path / "home"),
        ),
        base_url="http://127.0.0.1:8765",
    )


def _archivo(tmp_path: Path) -> Path:
    ruta = tmp_path / "descargas" / "paquete.bin"
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_bytes(CONTENIDO)
    return ruta


def test_snapshot_incluye_recomendaciones_y_cuarentena(tmp_path: Path) -> None:
    client = _cliente(tmp_path, _archivo(tmp_path))
    response = client.get("/api/v1/snapshot")

    assert response.status_code == 200
    reporte = ReportV1.model_validate(response.json())
    assert reporte.recomendaciones
    assert reporte.cuarentena is not None


def test_ciclo_plan_aplicar_listar_y_restaurar(tmp_path: Path) -> None:
    archivo = _archivo(tmp_path)
    client = _cliente(tmp_path, archivo)

    reporte = ReportV1.model_validate(client.get("/api/v1/snapshot").json())
    assert reporte.recomendaciones
    plan_resp = client.post(
        "/api/v1/plan",
        json={"recomendaciones": [reporte.recomendaciones[0].id]},
    )
    assert plan_resp.status_code == 200
    plan = PlanSalida.model_validate(plan_resp.json())

    apply_resp = client.post(
        "/api/v1/apply", json={"plan_id": plan.plan_id, "confirmar": True}
    )
    assert apply_resp.status_code == 200
    aplicado = ApplySalida.model_validate(apply_resp.json())
    assert aplicado.resultados[0].estado == "ok"
    assert not archivo.exists()

    lista_resp = client.get("/api/v1/quarantine")
    assert lista_resp.status_code == 200
    lista = QuarantineSalida.model_validate(lista_resp.json())
    assert len(lista.elementos) == 1

    restore_resp = client.post(
        "/api/v1/restore",
        json={"id_cuarentena": lista.elementos[0].id_cuarentena},
    )
    assert restore_resp.status_code == 200
    restaurado = RestoreSalida.model_validate(restore_resp.json())
    assert Path(restaurado.ruta_restaurada) == archivo
    assert archivo.read_bytes() == CONTENIDO


def test_apply_exige_confirmacion() -> None:
    client = TestClient(
        crear_app(SensorFalso(), MAQUINA), base_url="http://127.0.0.1:8765"
    )
    for body in ({"plan_id": "x"}, {"plan_id": "x", "confirmar": False}):
        response = client.post("/api/v1/apply", json=body)
        assert response.status_code == 400
        error = ErrorBody.model_validate(response.json())
        assert error.error.codigo == "accion_no_confirmada"


def test_apply_plan_desconocido() -> None:
    client = TestClient(
        crear_app(
            SensorFalso(),
            MAQUINA,
            rutas=FsPathResolver(),
            cuarentena=FsQuarantine("/tmp/companion-test-cuarentena"),
        ),
        base_url="http://127.0.0.1:8765",
    )
    response = client.post("/api/v1/apply", json={"plan_id": "x", "confirmar": True})
    assert response.status_code == 404
    assert (
        ErrorBody.model_validate(response.json()).error.codigo == "plan_no_encontrado"
    )


def test_restore_elemento_desconocido(tmp_path: Path) -> None:
    client = TestClient(
        crear_app(
            SensorFalso(), MAQUINA, cuarentena=FsQuarantine(tmp_path / "cuarentena")
        ),
        base_url="http://127.0.0.1:8765",
    )
    response = client.post("/api/v1/restore", json={"id_cuarentena": "x"})
    assert response.status_code == 404
    assert (
        ErrorBody.model_validate(response.json()).error.codigo
        == "elemento_no_encontrado"
    )


def test_plan_recomendacion_desconocida(tmp_path: Path) -> None:
    client = _cliente(tmp_path, _archivo(tmp_path))
    response = client.post("/api/v1/plan", json={"recomendaciones": ["x"]})
    assert response.status_code == 404
    assert (
        ErrorBody.model_validate(response.json()).error.codigo == "plan_no_encontrado"
    )
