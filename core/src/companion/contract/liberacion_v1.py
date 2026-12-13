"""Contrato liberacion@1: análisis por proceso y cuerpos de /api/v1/liberacion (ADR 0014)."""

from typing import Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from companion.contract.api_v1 import EstadoJob
from companion.contract.report_v1 import Riesgo

Recurso = Literal["cpu", "ram"]
AccionAuditada = Literal["renice", "cerrar_proceso"]


class _Modelo(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class Dependiente(_Modelo):
    pid: int
    nombre: str
    relacion: Literal["padre", "hijo"]


class ExplicacionAgente(BaseModel):
    """Lo único que la IA puede aportar. Cualquier otro campo (p. ej. dependientes) se ignora."""

    pid: int
    create_time: AwareDatetime
    que_es: str = Field(max_length=400)
    si_se_baja: str = Field(max_length=400)
    si_se_cierra: str = Field(max_length=400)
    riesgo: Riesgo


class AnalisisProceso(_Modelo):
    pid: int
    nombre: str
    create_time: AwareDatetime
    cpu_porcentaje: float | None
    memoria_bytes: int | None
    que_es: str = Field(max_length=400)
    si_se_baja: str = Field(max_length=400)
    si_se_cierra: str = Field(max_length=400)
    riesgo: Riesgo
    # None = no verificable (permiso denegado o proceso desaparecido); nunca lo pone la IA.
    dependientes: list[Dependiente] | None


class AnalisisLiberacionV1(_Modelo):
    # `schema` choca con BaseModel.schema: atributo `schema_` con alias.
    schema_: Literal["liberacion@1"] = Field(alias="schema")
    recurso: Recurso
    harness: str
    procesos: list[AnalisisProceso] = Field(max_length=5)


class AnalisisLiberacionEntrada(_Modelo):
    harness: str
    recurso: Recurso
    # Sin tipo estricto: cualquier valor distinto de true da 400, no 422.
    consentimiento: object = None


class JobLiberacionSalida(_Modelo):
    id: str
    estado: EstadoJob
    analisis: AnalisisLiberacionV1 | None = None
    detalle: str | None = None


class CerrarEntrada(_Modelo):
    id_analisis: str
    pid: int
    # sin confirmacion=true no valida: la API responde accion_no_confirmada
    confirmacion: Literal[True]


class CerrarSalida(_Modelo):
    pid: int
    nombre: str
    senal: Literal["SIGTERM"]
    # False: la señal se envió pero el proceso sigue vivo tras la espera (sin SIGKILL).
    terminado: bool


class ReniceLiberacionEntrada(_Modelo):
    id_analisis: str
    pid: int
    # sin confirmacion=true no valida: la API responde accion_no_confirmada
    confirmacion: Literal[True]


class ReniceLiberacionSalida(_Modelo):
    pid: int
    nombre: str
    nice_anterior: int
    nice_nuevo: int


class EntradaAuditoria(_Modelo):
    fecha: AwareDatetime
    recurso: Recurso
    pid: int
    nombre: str
    accion: AccionAuditada
    prioridad_anterior: int | None
    prioridad_nueva: int | None
    dependientes: list[Dependiente] | None
    riesgo: Riesgo | None
    resultado: str


class AuditoriaSalida(_Modelo):
    entradas: list[EntradaAuditoria]
