"""Los esquemas commiteados en contracts/ deben coincidir con los modelos Pydantic."""

import json
from typing import get_args

from companion.contract import export
from companion.contract.api_v1 import EstadoJob


def test_estados_de_job_son_los_del_contrato():
    assert get_args(EstadoJob) == ("pendiente", "listo", "error", "cancelado")


def test_schema_api_v1_commiteado_esta_al_dia():
    commiteado = json.loads(
        (export.DIR_POR_DEFECTO / "api_v1.schema.json").read_text(encoding="utf-8")
    )
    assert commiteado == export.esquema_api_v1(), (
        "contracts/api_v1.schema.json desactualizado: "
        "uv run python -m companion.contract.export && (cd ui && bun run contrato)"
    )
    job = commiteado["$defs"]["JobSalida"]["properties"]["estado"]
    assert job["enum"] == list(get_args(EstadoJob))


def test_schema_liberacion_v1_commiteado_esta_al_dia():
    commiteado = json.loads(
        (export.DIR_POR_DEFECTO / "liberacion_v1.schema.json").read_text(
            encoding="utf-8"
        )
    )
    assert commiteado == export.esquema_liberacion_v1(), (
        "contracts/liberacion_v1.schema.json desactualizado: "
        "uv run python -m companion.contract.export"
    )
