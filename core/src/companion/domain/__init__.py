"""Reglas y textos del dominio de Companion."""

from companion.domain.reglas import (
    EXTENSIONES_BD,
    EXTENSIONES_INSTALADOR,
    UMBRAL_BYTES,
    clasificar,
    es_protegida,
    id_recomendacion,
    supera_umbral,
)

__all__ = [
    "EXTENSIONES_BD",
    "EXTENSIONES_INSTALADOR",
    "UMBRAL_BYTES",
    "clasificar",
    "es_protegida",
    "id_recomendacion",
    "supera_umbral",
]
