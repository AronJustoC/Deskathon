"""Interfaz de línea de comandos para Penguin Ops."""

from __future__ import annotations

import argparse
import sys
from collections.abc import Sequence

from companion.adapters.cuarentena_fs import FsQuarantine, raiz_cuarentena_por_defecto
from companion.application.cuarentena import ListarCuarentena, RestaurarElemento
from companion.application.errores import ErrorAplicacion


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="companion")
    subparsers = parser.add_subparsers(dest="comando", required=True)
    subparsers.add_parser(
        "quarantine",
        aliases=["list"],
        help="lista los elementos en cuarentena",
    )
    restore_parser = subparsers.add_parser(
        "restore", help="restaura un elemento de la cuarentena"
    )
    restore_parser.add_argument("id_cuarentena")
    args = parser.parse_args(argv)

    cuarentena = FsQuarantine(raiz_cuarentena_por_defecto())
    try:
        if args.comando in ("quarantine", "list"):
            salida = ListarCuarentena(cuarentena).ejecutar()
            if not salida.elementos:
                print("La cuarentena está vacía.")
                return 0
            for elemento in salida.elementos:
                print(
                    f"{elemento.id_cuarentena} | {elemento.tamano_bytes} bytes | "
                    f"{elemento.movido_en.isoformat()} | {elemento.ruta_original}"
                )
            n = len(salida.elementos)
            etiqueta = "elemento" if n == 1 else "elementos"
            print(f"Total: {salida.bytes_en_cuarentena} bytes en {n} {etiqueta}.")
            return 0

        salida = RestaurarElemento(cuarentena).ejecutar(args.id_cuarentena)
        print(f"Restaurado {salida.id_cuarentena} -> {salida.ruta_restaurada}")
        return 0
    except ErrorAplicacion as exc:
        print(f"Error ({exc.codigo.value}): {exc.mensaje}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
