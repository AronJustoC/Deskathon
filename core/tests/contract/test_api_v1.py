"""Contrato de la API v1: cuerpos y formato de error (docs/arquitectura/contrato-report-v1.md)."""

import pytest
from pydantic import ValidationError

from companion.contract.api_v1 import (
    ApplyEntrada,
    ApplySalida,
    CodigoError,
    ErrorBody,
    PlanSalida,
    QuarantineSalida,
    RestoreSalida,
    ResultadoApply,
)

CODIGOS = [
    "plan_no_encontrado",
    "elemento_no_encontrado",
    "ruta_protegida",
    "accion_no_confirmada",
    "acceso_denegado",
    "fuera_de_disco",
    "no_implementado",
    "proceso_no_encontrado",
    "proceso_cambiado",
    "limite_alcanzado",
]


def test_apply_sin_confirmar_no_valida():
    with pytest.raises(ValidationError):
        ApplyEntrada.model_validate({"plan_id": "p1"})


def test_apply_con_confirmar_true_valida():
    entrada = ApplyEntrada.model_validate({"plan_id": "p1", "confirmar": True})
    assert entrada.confirmar is True


def test_codigo_error_tiene_los_codigos_del_contrato():
    assert sorted(c.value for c in CodigoError) == sorted(CODIGOS)


def test_cada_codigo_pasa_en_error_body():
    for codigo in CODIGOS:
        body = {"error": {"codigo": codigo, "mensaje": "m", "detalle": {}}}
        assert ErrorBody.model_validate(body).error.codigo == codigo


def test_codigo_desconocido_no_valida():
    body = {"error": {"codigo": "inventado", "mensaje": "m", "detalle": {}}}
    with pytest.raises(ValidationError):
        ErrorBody.model_validate(body)


def test_resultado_apply_error_sin_texto_no_valida():
    with pytest.raises(ValidationError):
        ResultadoApply.model_validate(
            {"id": "rec-001", "estado": "error", "id_cuarentena": None, "error": None}
        )
    with pytest.raises(ValidationError):
        ResultadoApply.model_validate(
            {"id": "rec-001", "estado": "error", "id_cuarentena": None, "error": ""}
        )


def test_ejemplo_plan_salida_valida():
    ejemplo = {
        "plan_id": "9b1e...",
        "elementos": [
            {
                "id": "rec-001",
                "ruta": "/home/aron/.cache/pip",
                "tamano_bytes": 2147483648,
                "accion": "mover_a_cuarentena",
                "destino": "<cuarentena>/rec-001",
                "riesgo": "bajo",
                "consecuencias": {"procesos_abiertos": [], "programas": []},
            }
        ],
    }
    assert PlanSalida.model_validate(ejemplo).elementos[0].id == "rec-001"


def test_ejemplo_apply_salida_valida():
    ejemplo = {
        "plan_id": "9b1e...",
        "resultados": [
            {"id": "rec-001", "estado": "ok", "id_cuarentena": "q-001", "error": None}
        ],
    }
    assert ApplySalida.model_validate(ejemplo).resultados[0].estado == "ok"


def test_ejemplo_restore_salida_valida():
    ejemplo = {"id_cuarentena": "q-001", "ruta_restaurada": "/home/aron/.cache/pip"}
    assert RestoreSalida.model_validate(ejemplo).id_cuarentena == "q-001"


def test_ejemplo_quarantine_salida_valida():
    ejemplo = {
        "elementos": [
            {
                "id_cuarentena": "q-001",
                "ruta_original": "/home/aron/.cache/pip",
                "tamano_bytes": 2147483648,
                "movido_en": "2026-12-11T15:10:00Z",
            }
        ],
        "bytes_en_cuarentena": 2147483648,
    }
    assert QuarantineSalida.model_validate(ejemplo).bytes_en_cuarentena == 2147483648
