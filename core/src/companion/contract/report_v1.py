"""Modelos Pydantic de report@1 (docs/arquitectura/contrato-report-v1.md).

Cada campo puede ser None; la razón va en `no_disponible` (clave = ruta del campo).
"""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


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
    porcentaje: float | None = Field(default=None, ge=0, le=100)
    nucleos: int | None = None


class Ram(_Modelo):
    usado_bytes: int | None = None
    total_bytes: int | None = None


class Disco(_Modelo):
    libre_bytes: int | None = None
    total_bytes: int | None = None
    punto_montaje: str | None = None


class ProcesoTop(_Modelo):
    pid: int
    nombre: str
    cpu_porcentaje: float | None = None
    memoria_bytes: int | None = None
    create_time: datetime | None = None


class Procesos(_Modelo):
    total: int | None = None
    top: list[ProcesoTop] | None = None


class ProcesoAbierto(_Modelo):
    pid: int
    nombre: str


class Consecuencias(_Modelo):
    procesos_abiertos: list[ProcesoAbierto] | None = None
    programas: list[ProcesoAbierto] | None = None


class Recomendacion(_Modelo):
    id: str
    tipo: Tipo
    ruta: str
    tamano_bytes: int
    riesgo: Riesgo
    beneficio_texto: str
    riesgo_texto: str
    consecuencias: Consecuencias | None = None


class Cuarentena(_Modelo):
    bytes_en_cuarentena: int | None = None
    elementos: int | None = None


class ReportV1(_Modelo):
    # `schema` choca con BaseModel.schema: atributo `schema_` con alias.
    schema_: Literal["report@1"] = Field(alias="schema")
    generado_en: datetime
    machine_id: UUID
    report_id: UUID
    so: So
    cpu: Cpu | None = None
    ram: Ram | None = None
    disco: Disco | None = None
    procesos: Procesos | None = None
    recomendaciones: list[Recomendacion] | None = None
    cuarentena: Cuarentena | None = None
    no_disponible: dict[str, str] = Field(default_factory=dict)
