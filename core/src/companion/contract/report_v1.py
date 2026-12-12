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


class TipoSistema(StrEnum):
    MEMORIA_PROCESO = "memoria_proceso"
    CPU_SOSTENIDA = "cpu_sostenida"
    SEGUNDO_PLANO = "segundo_plano"
    PROCESO_ZOMBI = "proceso_zombi"
    SWAP_ALTO = "swap_alto"
    RIESGO_OOM = "riesgo_oom"
    PRESION_MEMORIA = "presion_memoria"
    PRESION_CPU = "presion_cpu"


class Metrica(StrEnum):
    USS_BYTES = "uss_bytes"
    CPU_PORCENTAJE_NUCLEO = "cpu_porcentaje_nucleo"
    SWAP_PORCENTAJE = "swap_porcentaje"
    RAM_PORCENTAJE = "ram_porcentaje"
    PSI_SOME_AVG10 = "psi_some_avg10"
    PSI_SOME_AVG60 = "psi_some_avg60"
    PSI_FULL_AVG60 = "psi_full_avg60"
    PROCESOS_ZOMBI = "procesos_zombi"


class Accion(StrEnum):
    RENICE = "renice"
    CERRAR_PROCESO = "cerrar_proceso"
    REINICIAR_PADRE = "reiniciar_padre"
    ACTIVAR_ZRAM = "activar_zram"
    SOLO_INFORMAR = "solo_informar"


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


class ProcesoSistema(_Modelo):
    pid: int
    nombre: str
    create_time: AwareDatetime | None


class RecomendacionSistema(_Modelo):
    id: str
    tipo: TipoSistema
    proceso: ProcesoSistema | None  # None en reglas globales (swap, PSI)
    pid_padre: int | None  # solo en proceso_zombi
    metrica: Metrica
    valor: float
    umbral: float
    ventana_s: int | None  # None si la lectura es instantánea
    accion: Accion
    reversible: bool
    riesgo: Riesgo
    beneficio_texto: str
    riesgo_texto: str


class Cuarentena(_Modelo):
    bytes_en_cuarentena: int | None
    elementos: int | None


class OcupacionCarpeta(_Modelo):
    # Solo el nombre de la carpeta (relativo al home), nunca una ruta absoluta.
    nombre: str
    bytes: int = Field(ge=0)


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
    # Top 6 de carpetas del home, de mayor a menor; `incompleto` si se cortó por tiempo.
    ocupacion_disco: list[OcupacionCarpeta] | None = Field(default=None, max_length=6)
    incompleto: bool = False
    no_disponible: dict[str, str]
    # Opcional: report@1 sin el campo sigue siendo válido.
    recomendaciones_sistema: list[RecomendacionSistema] | None = None
