"""Exporta los esquemas JSON de report@1, analisis@1 y api@1.

Uso: uv run python -m companion.contract.export [directorio]
Por defecto escribe en `contracts/` de la raíz del repo.
"""

import json
import sys
from pathlib import Path
from typing import Any

from pydantic import BaseModel
from pydantic.json_schema import models_json_schema

from companion.contract.analisis_v1 import AnalisisV1
from companion.contract.api_v1 import (
    ApplyEntrada,
    ApplySalida,
    EliminarSalida,
    ErrorBody,
    JobCreado,
    JobSalida,
    PlanEntrada,
    PlanSalida,
    QuarantineSalida,
    ReniceEntrada,
    ReniceSalida,
    RestoreEntrada,
    RestoreSalida,
    VaciarEntrada,
    VaciarSalida,
)
from companion.contract.liberacion_v1 import (
    AnalisisLiberacionEntrada,
    AnalisisLiberacionV1,
    AuditoriaSalida,
    CerrarEntrada,
    CerrarSalida,
    JobLiberacionSalida,
    ReniceLiberacionEntrada,
    ReniceLiberacionSalida,
)
from companion.contract.report_v1 import ReportV1

RAIZ_REPO = Path(__file__).resolve().parents[4]
DIR_POR_DEFECTO = RAIZ_REPO / "contracts"

MODELOS_API: tuple[type[BaseModel], ...] = (
    PlanEntrada,
    PlanSalida,
    ApplyEntrada,
    ApplySalida,
    RestoreEntrada,
    RestoreSalida,
    QuarantineSalida,
    EliminarSalida,
    VaciarEntrada,
    VaciarSalida,
    ReniceEntrada,
    ReniceSalida,
    JobCreado,
    JobSalida,
    ErrorBody,
)


def _serializar(esquema: dict[str, Any]) -> str:
    # Orden fijo de claves y salto final: dos ejecuciones dan bytes idénticos.
    return json.dumps(esquema, indent=2, sort_keys=True, ensure_ascii=False) + "\n"


def esquema_report_v1() -> dict[str, Any]:
    return ReportV1.model_json_schema(by_alias=True)


def esquema_analisis_v1() -> dict[str, Any]:
    return AnalisisV1.model_json_schema(by_alias=True)


def esquema_api_v1() -> dict[str, Any]:
    _, esquema = models_json_schema(
        [(modelo, "validation") for modelo in MODELOS_API],
        by_alias=True,
    )
    return esquema


def esquema_liberacion_v1() -> dict[str, Any]:
    _, esquema = models_json_schema(
        [
            (modelo, "validation")
            for modelo in (
                AnalisisLiberacionV1,
                AnalisisLiberacionEntrada,
                JobLiberacionSalida,
                CerrarEntrada,
                CerrarSalida,
                ReniceLiberacionEntrada,
                ReniceLiberacionSalida,
                AuditoriaSalida,
            )
        ],
        by_alias=True,
    )
    return esquema


def exportar(directorio: Path) -> None:
    directorio.mkdir(parents=True, exist_ok=True)
    (directorio / "report_v1.schema.json").write_text(
        _serializar(esquema_report_v1()), encoding="utf-8"
    )
    (directorio / "analisis_v1.schema.json").write_text(
        _serializar(esquema_analisis_v1()), encoding="utf-8"
    )
    (directorio / "api_v1.schema.json").write_text(
        _serializar(esquema_api_v1()), encoding="utf-8"
    )
    (directorio / "liberacion_v1.schema.json").write_text(
        _serializar(esquema_liberacion_v1()), encoding="utf-8"
    )


def main(argv: list[str] | None = None) -> int:
    argumentos = sys.argv[1:] if argv is None else argv
    directorio = Path(argumentos[0]) if argumentos else DIR_POR_DEFECTO
    exportar(directorio)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
