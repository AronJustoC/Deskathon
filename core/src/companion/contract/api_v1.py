"""Cuerpos JSON de la API v1 (docs/arquitectura/contrato-report-v1.md)."""

from enum import StrEnum
from typing import Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, model_validator

from companion.contract.analisis_v1 import AnalisisV1
from companion.contract.report_v1 import Consecuencias, Riesgo


class _Cuerpo(BaseModel):
    model_config = ConfigDict(extra="forbid")


class PlanEntrada(_Cuerpo):
    recomendaciones: list[str]


class ElementoPlan(_Cuerpo):
    id: str
    ruta: str
    tamano_bytes: int
    accion: Literal["mover_a_cuarentena"]
    destino: str
    riesgo: Riesgo
    consecuencias: Consecuencias | None


class PlanSalida(_Cuerpo):
    plan_id: str
    elementos: list[ElementoPlan]


class ApplyEntrada(_Cuerpo):
    plan_id: str
    # sin confirmar=true no valida: la API responde accion_no_confirmada
    confirmar: Literal[True]


class ResultadoApply(_Cuerpo):
    id: str
    estado: Literal["ok", "error"]
    id_cuarentena: str | None
    error: str | None

    @model_validator(mode="after")
    def _error_si_fallo(self) -> "ResultadoApply":
        if self.estado == "error" and not self.error:
            raise ValueError("estado=error exige texto en error")
        return self


class ApplySalida(_Cuerpo):
    plan_id: str
    resultados: list[ResultadoApply]


class RestoreEntrada(_Cuerpo):
    id_cuarentena: str


class RestoreSalida(_Cuerpo):
    id_cuarentena: str
    ruta_restaurada: str


class EliminarSalida(_Cuerpo):
    id_cuarentena: str
    bytes_liberados: int


class VaciarEntrada(_Cuerpo):
    # sin confirmar=true no valida: la API responde accion_no_confirmada
    confirmar: Literal[True]


class VaciarSalida(_Cuerpo):
    eliminados: int
    bytes_liberados: int


class ElementoCuarentena(_Cuerpo):
    id_cuarentena: str
    ruta_original: str
    tamano_bytes: int
    movido_en: AwareDatetime


class QuarantineSalida(_Cuerpo):
    elementos: list[ElementoCuarentena]
    bytes_en_cuarentena: int


class ReniceEntrada(_Cuerpo):
    id_recomendacion: str
    # sin confirmacion=true no valida: la API responde accion_no_confirmada
    confirmacion: Literal[True]


class ReniceSalida(_Cuerpo):
    id_recomendacion: str
    pid: int
    nice_anterior: int
    nice_nuevo: int


# Estados de un job de análisis; el contrato TS se genera desde este Literal.
EstadoJob = Literal["pendiente", "listo", "error", "cancelado"]


class JobCreado(_Cuerpo):
    """Respuesta 202 de POST /api/v1/analisis."""

    id: str
    estado: EstadoJob


class JobSalida(_Cuerpo):
    """Respuesta 200 de GET y DELETE /api/v1/analisis/{id}."""

    id: str
    estado: EstadoJob
    analisis: AnalisisV1 | None = None
    detalle: str | None = None


class CodigoError(StrEnum):
    PROCESO_NO_ENCONTRADO = "proceso_no_encontrado"
    PROCESO_CAMBIADO = "proceso_cambiado"
    PLAN_NO_ENCONTRADO = "plan_no_encontrado"
    ELEMENTO_NO_ENCONTRADO = "elemento_no_encontrado"
    RUTA_PROTEGIDA = "ruta_protegida"
    ACCION_NO_CONFIRMADA = "accion_no_confirmada"
    ACCESO_DENEGADO = "acceso_denegado"
    FUERA_DE_DISCO = "fuera_de_disco"
    NO_IMPLEMENTADO = "no_implementado"
    LIMITE_ALCANZADO = "limite_alcanzado"


class DetalleError(_Cuerpo):
    codigo: CodigoError
    mensaje: str
    detalle: dict[str, object]


class ErrorBody(_Cuerpo):
    # Forma de docs/arquitectura/especificacion-backend.md, sección 5.
    error: DetalleError
