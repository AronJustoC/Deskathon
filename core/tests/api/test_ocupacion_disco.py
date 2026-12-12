"""ocupacion_disco en AnalizarSistema y en GET /api/v1/snapshot con puerto falso."""

from __future__ import annotations

import json
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from companion.api.app import crear_app
from companion.application.analizar_sistema import AnalizarSistema
from companion.application.ports import (
    CarpetaOcupada,
    LecturaCpu,
    LecturaDisco,
    LecturaProcesos,
    LecturaRam,
)
from companion.contract.report_v1 import OcupacionCarpeta, ReportV1, So

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
HOME = "/home/persona"


class SensorFalso:
    def cpu(self) -> LecturaCpu:
        return LecturaCpu(porcentaje=1.0, nucleos=2)

    def ram(self) -> LecturaRam:
        return LecturaRam(usado_bytes=1, total_bytes=2)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(libre_bytes=1, total_bytes=2, punto_montaje="/")

    def procesos_top(self, n: int) -> LecturaProcesos:
        return LecturaProcesos(total=0, top=[])


class OcupacionFalsa:
    def __init__(self, lectura: tuple[list[CarpetaOcupada], bool] | None) -> None:
        self.lectura = lectura
        self.homes: list[str] = []

    def top(self, home: str) -> tuple[list[CarpetaOcupada], bool] | None:
        self.homes.append(home)
        return self.lectura


CARPETAS = [CarpetaOcupada("Videos", 900), CarpetaOcupada("Documentos", 100)]


def test_caso_de_uso_incluye_desglose_e_incompleto() -> None:
    puerto = OcupacionFalsa((CARPETAS, True))
    informe = AnalizarSistema(SensorFalso(), home=HOME, ocupacion=puerto).ejecutar(
        MAQUINA, So.LINUX
    )
    assert informe.ocupacion_disco == [
        OcupacionCarpeta(nombre="Videos", bytes=900),
        OcupacionCarpeta(nombre="Documentos", bytes=100),
    ]
    assert informe.incompleto is True
    assert puerto.homes == [HOME]


def test_caso_de_uso_lectura_fallida_deja_null_con_razon() -> None:
    informe = AnalizarSistema(
        SensorFalso(), home=HOME, ocupacion=OcupacionFalsa(None)
    ).ejecutar(MAQUINA, So.LINUX)
    assert informe.ocupacion_disco is None
    assert informe.incompleto is False
    assert informe.no_disponible["ocupacion_disco"] == "no_disponible"


def test_contrato_rechaza_mas_de_seis_y_bytes_negativos() -> None:
    base = AnalizarSistema(SensorFalso()).ejecutar(MAQUINA, So.LINUX)
    volcado = base.model_dump(by_alias=True, mode="json")
    siete = [{"nombre": f"d{i}", "bytes": i} for i in range(7)]
    with pytest.raises(ValidationError):
        ReportV1.model_validate({**volcado, "ocupacion_disco": siete})
    with pytest.raises(ValidationError):
        OcupacionCarpeta(nombre="x", bytes=-1)


def test_snapshot_incluye_ocupacion_sin_rutas_absolutas() -> None:
    cliente = TestClient(
        crear_app(
            SensorFalso(),
            MAQUINA,
            ocupacion=OcupacionFalsa((CARPETAS, False)),
            home=HOME,
        ),
        base_url="http://127.0.0.1:8765",
    )
    resp = cliente.get("/api/v1/snapshot")
    assert resp.status_code == 200
    cuerpo = resp.json()
    assert cuerpo["ocupacion_disco"] == [
        {"nombre": "Videos", "bytes": 900},
        {"nombre": "Documentos", "bytes": 100},
    ]
    assert cuerpo["incompleto"] is False
    assert HOME not in json.dumps(cuerpo["ocupacion_disco"])
    assert all("/" not in c["nombre"] for c in cuerpo["ocupacion_disco"])
