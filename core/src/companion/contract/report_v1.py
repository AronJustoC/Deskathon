"""Modelos Pydantic de report@1 (docs/arquitectura/contrato-report-v1.md).

Cada campo va presente, aunque su valor sea None; la razón va en `no_disponible`
(clave = ruta del campo).
"""

from __future__ import annotations

from enum import StrEnum
from typing import Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field


class So(StrEnum):
    LINUX = "linux"
    WINDOWS = "windows"
    MACOS = "macos"


class Tipo(StrEnum):
    CACHE = "cache"
    INSTALADOR = "instalador"
    ARCHIVO_GRANDE = "archivo_grande"


class Riesgo(StrEnum):
    BAJO = "bajo"
    MEDIO = "medio"
    ALTO = "alto"


class _Modelo(BaseModel):
    model_config = ConfigDict(populate_by_name=True)


class Cpu(_Modelo):
    porcentaje: float | None = Field(ge=0, le=100)
    nucleos: int | None


class Ram(_Modelo):
    usado_bytes: int | None
    total_bytes: int | None


class Disco(_Modelo):
    libre_bytes: int | None
    total_bytes: int | None
    punto_montaje: str | None


class ProcesoTop(_Modelo):
    pid: int
    nombre: str
    cpu_porcentaje: float | None
    memoria_bytes: int | None
    create_time: AwareDatetime | None


class Procesos(_Modelo):
    total: int | None
    top: list[ProcesoTop] | None


class ProcesoAbierto(_Modelo):
    pid: int
    nombre: str


class Consecuencias(_Modelo):
    procesos_abiertos: list[ProcesoAbierto] | None
    programas: list[ProcesoAbierto] | None


class Recomendacion(_Modelo):
    id: str
    tipo: Tipo
    ruta: str
    tamano_bytes: int
    riesgo: Riesgo
    beneficio_texto: str
    riesgo_texto: str
    consecuencias: Consecuencias | None


class Cuarentena(_Modelo):
    bytes_en_cuarentena: int | None
    elementos: int | None


class ReportV1(_Modelo):
    # `schema` choca con BaseModel.schema: atributo `schema_` con alias.
    schema_: Literal["report@1"] = Field(alias="schema")
    generado_en: AwareDatetime
    machine_id: UUID
    report_id: UUID
    so: So
    cpu: Cpu | None
    ram: Ram | None
    disco: Disco | None
    procesos: Procesos | None
    recomendaciones: list[Recomendacion] | None
    cuarentena: Cuarentena | None
    no_disponible: dict[str, str]
