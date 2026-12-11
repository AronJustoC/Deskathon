from pathlib import Path

import pytest
from pydantic import ValidationError

from companion.contract.export import _serializar, esquema_report_v1
from companion.contract.report_v1 import ReportV1

EJEMPLO = {
    "schema": "report@1",
    "generado_en": "2026-12-11T15:04:05Z",
    "machine_id": "3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90",
    "report_id": "a1c4e7d2-5b36-4f18-8c9a-0d3e2f1b4a67",
    "so": "linux",
    "cpu": {"porcentaje": 23.5, "nucleos": 8},
    "ram": {"usado_bytes": 9126805504, "total_bytes": 16777216000},
    "disco": {
        "libre_bytes": 120259084288,
        "total_bytes": 512110190592,
        "punto_montaje": "/",
    },
    "procesos": {
        "total": 312,
        "top": [
            {
                "pid": 4821,
                "nombre": "firefox",
                "cpu_porcentaje": 12.4,
                "memoria_bytes": 1073741824,
                "create_time": "2026-12-11T09:12:00Z",
            }
        ],
    },
    "recomendaciones": [
        {
            "id": "rec-001",
            "tipo": "cache",
            "ruta": "/home/aron/.cache/pip",
            "tamano_bytes": 2147483648,
            "riesgo": "bajo",
            "beneficio_texto": "Libera 2 GB; pip vuelve a descargar lo que necesite.",
            "riesgo_texto": "Las próximas instalaciones serán más lentas.",
            "consecuencias": {
                "procesos_abiertos": [{"pid": 5310, "nombre": "pip"}],
                "programas": [{"pid": 5310, "nombre": "pip"}],
            },
        }
    ],
    "cuarentena": {"bytes_en_cuarentena": 0, "elementos": 0},
    "no_disponible": {},
}

ARCHIVO = Path(__file__).resolve().parents[3] / "contracts" / "report_v1.schema.json"


def test_ejemplo_valida():
    ReportV1.model_validate(EJEMPLO)


def test_esquema_versionado_identico():
    generado = _serializar(esquema_report_v1())
    assert generado.encode() == ARCHIVO.read_bytes()


def test_schema_v2_rechazado():
    with pytest.raises(ValidationError):
        ReportV1.model_validate({**EJEMPLO, "schema": "report@2"})
