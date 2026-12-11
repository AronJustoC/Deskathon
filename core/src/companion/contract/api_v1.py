"""Cuerpos JSON de la API v1 (docs/arquitectura/contrato-report-v1.md)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class _Cuerpo(BaseModel):
    model_config = ConfigDict(extra="forbid")


Riesgo = Literal["bajo", "medio", "alto"]


# ponytail: depende de report_v1 (T2), integrar al unir ramas (reusar sus Proceso/Consecuencias)
class ProcesoAbierto(_Cuerpo):
    pid: int
    nombre: str


# ponytail: depende de report_v1 (T2), integrar al unir ramas
class ConsecuenciasPlan(_Cuerpo):
    procesos_abiertos: list[ProcesoAbierto]
    programas: list[ProcesoAbierto]


class PlanEntrada(_Cuerpo):
    recomendaciones: list[str]


class ElementoPlan(_Cuerpo):
    id: str
    ruta: str
    tamano_bytes: int
    accion: Literal["mover_a_cuarentena"]
    destino: str
    riesgo: Riesgo
    consecuencias: ConsecuenciasPlan


class PlanSalida(_Cuerpo):
    plan_id: str
    elementos: list[ElementoPlan]


class ApplyEntrada(_Cuerpo):
    plan_id: str
    confirmar: bool = False  # sin confirmar=true la API responde 400


class ResultadoApply(_Cuerpo):
    id: str
    estado: Literal["ok", "error"]
    id_cuarentena: str | None = None
    error: str | None = None


class ApplySalida(_Cuerpo):
    plan_id: str
    resultados: list[ResultadoApply]


class RestoreEntrada(_Cuerpo):
    id_cuarentena: str


class RestoreSalida(_Cuerpo):
    id_cuarentena: str
    ruta_restaurada: str


class ElementoCuarentena(_Cuerpo):
    id_cuarentena: str
    ruta_original: str
    tamano_bytes: int
    movido_en: datetime


class QuarantineSalida(_Cuerpo):
    elementos: list[ElementoCuarentena]
    bytes_en_cuarentena: int


class ErrorBody(_Cuerpo):
    # El contrato no define cuerpo de error; forma mínima provisional.
    error: str
