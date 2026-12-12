"""Tests unitarios de los casos de uso RestaurarElemento y ListarCuarentena."""

from __future__ import annotations

from datetime import UTC, datetime

from companion.application.cuarentena import ListarCuarentena, RestaurarElemento
from companion.application.ports import EntradaCuarentena


class _QuarantineFalso:
    def __init__(
        self,
        entradas: list[EntradaCuarentena] | None = None,
        rutas_restauradas: dict[str, str] | None = None,
    ) -> None:
        self._entradas = list(entradas or [])
        self._rutas_restauradas = dict(rutas_restauradas or {})

    def raiz(self) -> str:
        return "/tmp/cuarentena"

    def destino(self, plan_id: str, rec_id: str) -> str:
        return f"/tmp/cuarentena/{plan_id}/{rec_id}"

    def mover(self, origen: str, destino: str) -> EntradaCuarentena:
        raise NotImplementedError

    def restaurar(self, id_cuarentena: str) -> str:
        return self._rutas_restauradas[id_cuarentena]

    def listar(self) -> list[EntradaCuarentena]:
        return list(self._entradas)


def test_restaurar_elemento_devuelve_ruta_restaurada_exacta() -> None:
    puerto = _QuarantineFalso(
        rutas_restauradas={"q-1": "/home/usuario/Descargas/archivo.zip"}
    )
    caso = RestaurarElemento(puerto)

    salida = caso.ejecutar("q-1")

    assert salida.id_cuarentena == "q-1"
    assert salida.ruta_restaurada == "/home/usuario/Descargas/archivo.zip"


def test_listar_cuarentena_con_dos_elementos_suma_bytes_y_mapea_campos() -> None:
    t1 = datetime(2026, 12, 11, 10, 0, tzinfo=UTC)
    t2 = datetime(2026, 12, 11, 11, 30, tzinfo=UTC)
    entradas = [
        EntradaCuarentena(
            id_cuarentena="q-1",
            ruta_original="/tmp/a",
            tamano_bytes=1024,
            movido_en=t1,
        ),
        EntradaCuarentena(
            id_cuarentena="q-2",
            ruta_original="/tmp/b",
            tamano_bytes=2048,
            movido_en=t2,
        ),
    ]
    caso = ListarCuarentena(_QuarantineFalso(entradas=entradas))

    salida = caso.ejecutar()

    assert salida.bytes_en_cuarentena == 3072
    assert len(salida.elementos) == 2
    assert salida.elementos[0].id_cuarentena == "q-1"
    assert salida.elementos[0].ruta_original == "/tmp/a"
    assert salida.elementos[0].tamano_bytes == 1024
    assert salida.elementos[0].movido_en == t1
    assert salida.elementos[1].id_cuarentena == "q-2"
    assert salida.elementos[1].ruta_original == "/tmp/b"
    assert salida.elementos[1].tamano_bytes == 2048
    assert salida.elementos[1].movido_en == t2


def test_listar_cuarentena_vacia() -> None:
    caso = ListarCuarentena(_QuarantineFalso(entradas=[]))

    salida = caso.ejecutar()

    assert salida.elementos == []
    assert salida.bytes_en_cuarentena == 0
