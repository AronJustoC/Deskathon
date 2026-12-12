"""Contrato analisis@1."""

from pathlib import Path

import pytest
from pydantic import ValidationError

from companion.contract.analisis_v1 import AnalisisV1
from companion.contract.export import _serializar, esquema_analisis_v1

EJEMPLO = {
    "schema": "analisis@1",
    "harness": "claude",
    "propuestas": [
        {
            "recomendacion_id": "rec-1",
            "accion": "renice",
            "justificacion": "Cache sin uso reciente.",
            "orden": 1,
        }
    ],
}

ARCHIVO = Path(__file__).resolve().parents[3] / "contracts" / "analisis_v1.schema.json"


def test_ejemplo_valida():
    AnalisisV1.model_validate(EJEMPLO)


def test_accion_fuera_de_enum_falla():
    malo = {
        **EJEMPLO,
        "propuestas": [{**EJEMPLO["propuestas"][0], "accion": "borrar_todo"}],
    }
    with pytest.raises(ValidationError):
        AnalisisV1.model_validate(malo)


def test_esquema_versionado_identico():
    assert _serializar(esquema_analisis_v1()).encode() == ARCHIVO.read_bytes()
