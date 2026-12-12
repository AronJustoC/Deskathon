"""Casos de uso de cuarentena: restaurar y listar elementos."""

from __future__ import annotations

from companion.application.ports import QuarantinePort
from companion.contract.api_v1 import (
    ElementoCuarentena,
    EliminarSalida,
    QuarantineSalida,
    RestoreSalida,
    VaciarSalida,
)


class EliminarElemento:
    """Borra definitivamente un elemento de cuarentena. Solo por acción explícita."""

    def __init__(self, cuarentena: QuarantinePort) -> None:
        self._cuarentena = cuarentena

    def ejecutar(self, id_cuarentena: str) -> EliminarSalida:
        bytes_liberados = self._cuarentena.eliminar(id_cuarentena)
        return EliminarSalida(
            id_cuarentena=id_cuarentena, bytes_liberados=bytes_liberados
        )


class VaciarCuarentena:
    """Borra definitivamente todo lo que hay en cuarentena. Solo por acción explícita."""

    def __init__(self, cuarentena: QuarantinePort) -> None:
        self._cuarentena = cuarentena

    def ejecutar(self) -> VaciarSalida:
        eliminados, bytes_liberados = self._cuarentena.vaciar()
        return VaciarSalida(eliminados=eliminados, bytes_liberados=bytes_liberados)


class RestaurarElemento:
    """Restaura un elemento previamente movido a cuarentena."""

    def __init__(self, cuarentena: QuarantinePort) -> None:
        self._cuarentena = cuarentena

    def ejecutar(self, id_cuarentena: str) -> RestoreSalida:
        ruta = self._cuarentena.restaurar(id_cuarentena)
        return RestoreSalida(id_cuarentena=id_cuarentena, ruta_restaurada=ruta)


class ListarCuarentena:
    """Lista los elementos en cuarentena y calcula el total de bytes."""

    def __init__(self, cuarentena: QuarantinePort) -> None:
        self._cuarentena = cuarentena

    def ejecutar(self) -> QuarantineSalida:
        entradas = self._cuarentena.listar()
        elementos = [
            ElementoCuarentena(
                id_cuarentena=e.id_cuarentena,
                ruta_original=e.ruta_original,
                tamano_bytes=e.tamano_bytes,
                movido_en=e.movido_en,
            )
            for e in entradas
        ]
        bytes_en_cuarentena = sum(e.tamano_bytes for e in entradas)
        return QuarantineSalida(
            elementos=elementos,
            bytes_en_cuarentena=bytes_en_cuarentena,
        )
