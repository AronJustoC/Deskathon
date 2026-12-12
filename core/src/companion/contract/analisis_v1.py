"""Contrato analisis@1: propuestas del agente sobre un snapshot report@1."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from companion.contract.report_v1 import Accion


class _Modelo(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)


# Accion del agente: las de report@1 más mover_a_cuarentena (plan reversible, sin borrado).
AccionAgente = Accion | Literal["mover_a_cuarentena"]


class PropuestaAgente(_Modelo):
    recomendacion_id: str
    accion: AccionAgente
    justificacion: str = Field(max_length=400)
    orden: int = Field(ge=1)


class AnalisisV1(_Modelo):
    # `schema` choca con BaseModel.schema: atributo `schema_` con alias.
    schema_: Literal["analisis@1"] = Field(alias="schema")
    harness: str
    propuestas: list[PropuestaAgente]
