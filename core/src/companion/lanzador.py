"""Comando `penguin`: arranca el núcleo local en 127.0.0.1 y abre el navegador."""

from __future__ import annotations

import argparse
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path

import uvicorn

from companion.api.__main__ import _dir_ui, crear_app_local

HOST = "127.0.0.1"
PUERTO = 8765


def _esperar_puerto(puerto: int, intentos: int = 50) -> bool:
    """Espera (hasta ~5 s) a que el servidor acepte conexiones."""
    for _ in range(intentos):
        with socket.socket() as sock:
            if sock.connect_ex((HOST, puerto)) == 0:
                return True
        time.sleep(0.1)
    return False


def _abrir_navegador(url: str, puerto: int) -> None:
    if _esperar_puerto(puerto):
        webbrowser.open(url, new=1)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="penguin", description="Arranca PenguinOps y abre el navegador."
    )
    parser.add_argument(
        "--no-browser", action="store_true", help="no abre el navegador"
    )
    parser.add_argument(
        "--port", type=int, default=PUERTO, help=f"puerto local (por defecto {PUERTO})"
    )
    args = parser.parse_args(argv)

    dir_ui: Path = _dir_ui()
    if not dir_ui.exists():
        print(
            "Falta la interfaz: ejecuta `bun run build` en ui/ antes de `penguin`.",
            file=sys.stderr,
        )
        return 1

    url = f"http://{HOST}:{args.port}/"
    if not args.no_browser:
        threading.Thread(
            target=_abrir_navegador, args=(url, args.port), daemon=True
        ).start()
    print(f"PenguinOps en {url}  (Ctrl+C para salir)")
    uvicorn.run(
        crear_app_local(),
        host=HOST,
        port=args.port,
        timeout_graceful_shutdown=2,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
