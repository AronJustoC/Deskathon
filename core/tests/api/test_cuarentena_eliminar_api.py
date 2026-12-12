"""HTTP de borrado definitivo: DELETE de uno y de todo, con confirmación."""

from __future__ import annotations

from pathlib import Path
from uuid import UUID

from fastapi.testclient import TestClient

from companion.adapters.cuarentena_fs import FsQuarantine
from companion.api.app import crear_app
from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProcesos,
    LecturaRam,
)
from companion.contract.api_v1 import (
    EliminarSalida,
    ErrorBody,
    QuarantineSalida,
    VaciarSalida,
)

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
BASE = "http://127.0.0.1:8765"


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
        return LecturaCpu(1.0, 8)

    def ram(self) -> LecturaRam:
        return LecturaRam(1_000, 16_000)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(1, 2, "/")

    def procesos_top(self, n: int) -> LecturaProcesos:
        return LecturaProcesos(0, [])


def _cliente(tmp_path: Path) -> tuple[TestClient, FsQuarantine]:
    cuarentena = FsQuarantine(tmp_path / "cuarentena")
    client = TestClient(
        crear_app(SensorFalso(), MAQUINA, cuarentena=cuarentena), base_url=BASE
    )
    return client, cuarentena


def _poner_en_cuarentena(
    cuarentena: FsQuarantine, tmp_path: Path, nombre: str, contenido: bytes
) -> str:
    origen = tmp_path / nombre
    origen.write_bytes(contenido)
    entrada = cuarentena.mover(str(origen), cuarentena.destino("p1", nombre))
    return entrada.id_cuarentena


def test_delete_elemento_lo_borra_y_sale_de_la_lista(tmp_path: Path) -> None:
    client, cuarentena = _cliente(tmp_path)
    id_q = _poner_en_cuarentena(cuarentena, tmp_path, "cache.bin", b"z" * 64)

    response = client.delete(f"/api/v1/quarantine/{id_q}")

    assert response.status_code == 200
    salida = EliminarSalida.model_validate(response.json())
    assert salida.id_cuarentena == id_q
    assert salida.bytes_liberados == 64
    lista = QuarantineSalida.model_validate(client.get("/api/v1/quarantine").json())
    assert lista.elementos == []
    assert lista.bytes_en_cuarentena == 0


def test_delete_elemento_desconocido_responde_404(tmp_path: Path) -> None:
    client, _ = _cliente(tmp_path)
    response = client.delete("/api/v1/quarantine/q-nada")
    assert response.status_code == 404
    error = ErrorBody.model_validate(response.json())
    assert error.error.codigo == "elemento_no_encontrado"


def test_vaciar_exige_confirmacion(tmp_path: Path) -> None:
    client, cuarentena = _cliente(tmp_path)
    _poner_en_cuarentena(cuarentena, tmp_path, "a.bin", b"a")

    for body in (None, {}, {"confirmar": False}):
        response = client.request("DELETE", "/api/v1/quarantine", json=body)
        assert response.status_code == 400
        error = ErrorBody.model_validate(response.json())
        assert error.error.codigo == "accion_no_confirmada"

    assert len(cuarentena.listar()) == 1


def test_vaciar_con_confirmacion_borra_todo(tmp_path: Path) -> None:
    client, cuarentena = _cliente(tmp_path)
    _poner_en_cuarentena(cuarentena, tmp_path, "a.bin", b"a" * 3)
    _poner_en_cuarentena(cuarentena, tmp_path, "b.bin", b"b" * 4)

    response = client.request("DELETE", "/api/v1/quarantine", json={"confirmar": True})

    assert response.status_code == 200
    salida = VaciarSalida.model_validate(response.json())
    assert (salida.eliminados, salida.bytes_liberados) == (2, 7)
    lista = QuarantineSalida.model_validate(client.get("/api/v1/quarantine").json())
    assert lista.elementos == []
    assert lista.bytes_en_cuarentena == 0


def test_borrado_sin_servicio_de_cuarentena_responde_501(tmp_path: Path) -> None:
    client = TestClient(crear_app(SensorFalso(), MAQUINA), base_url=BASE)
    assert client.delete("/api/v1/quarantine/q-1").status_code == 501
    response = client.request("DELETE", "/api/v1/quarantine", json={"confirmar": True})
    assert response.status_code == 501
