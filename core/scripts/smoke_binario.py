"""Comprueba que el binario Companion arranca y sirve un snapshot válido."""

from __future__ import annotations

import os
import platform
import signal
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

from companion.contract.report_v1 import ReportV1

_URL = "http://127.0.0.1:8765/api/v1/snapshot"
_SO_RUNNER = {"Linux": "linux", "Windows": "windows", "Darwin": "macos"}


class SmokeError(Exception):
    """Error esperado en la comprobación del binario."""


def _log_proceso(log_path: Path) -> str:
    try:
        return log_path.read_text(encoding="utf-8", errors="replace").strip()
    except OSError:
        return ""


def _detener(proceso: subprocess.Popen[bytes], log_path: Path) -> None:
    if proceso.poll() is not None:
        return

    try:
        if os.name == "nt":
            proceso.terminate()
        else:
            proceso.send_signal(signal.SIGINT)
        proceso.wait(timeout=10)
    except subprocess.TimeoutExpired:
        proceso.kill()
        proceso.wait()
        raise SmokeError("el proceso no terminó en 10 s tras la señal") from None
    except OSError as error:
        proceso.kill()
        proceso.wait()
        raise SmokeError(f"no se pudo detener el proceso: {error}") from error


def ejecutar(ruta: Path) -> tuple[str, float]:
    if not ruta.is_file():
        raise SmokeError(f"no existe el ejecutable: {ruta}")

    sistema = _SO_RUNNER.get(platform.system())
    if sistema is None:
        raise SmokeError(f"SO de runner no soportado: {platform.system()}")

    try:
        conexion = socket.create_connection(("127.0.0.1", 8765), timeout=0.5)
    except (ConnectionRefusedError, TimeoutError):
        pass
    except OSError as error:
        raise SmokeError(f"no se pudo comprobar 127.0.0.1:8765: {error}") from error
    else:
        conexion.close()
        raise SmokeError(
            "127.0.0.1:8765 está ocupado por otro proceso; no se iniciará el binario"
        )

    with tempfile.TemporaryDirectory(prefix="companion-smoke-") as temporal:
        directorio = Path(temporal)
        entorno = os.environ.copy()
        for variable in ("PYTHONPATH", "PYTHONHOME", "VIRTUAL_ENV"):
            entorno.pop(variable, None)
        entorno["HOME"] = temporal
        entorno["USERPROFILE"] = temporal
        log_path = directorio / "binario.log"
        proceso: subprocess.Popen[bytes] | None = None

        try:
            with log_path.open("wb") as log:
                proceso = subprocess.Popen(
                    [str(ruta.resolve())],
                    cwd=directorio,
                    env=entorno,
                    stdin=subprocess.DEVNULL,
                    stdout=log,
                    stderr=subprocess.STDOUT,
                )

            inicio = time.monotonic()
            while time.monotonic() - inicio < 90:
                codigo = proceso.poll()
                if codigo is not None:
                    raise SmokeError(
                        f"el proceso terminó antes de responder (código {codigo})"
                    )
                try:
                    with urlopen(_URL, timeout=2) as respuesta:
                        if respuesta.status != 200:
                            raise SmokeError(
                                f"GET snapshot devolvió {respuesta.status}"
                            )
                        try:
                            reporte = ReportV1.model_validate_json(respuesta.read())
                        except ValueError as error:
                            raise SmokeError(
                                f"el cuerpo no valida como ReportV1: {error}"
                            ) from error
                    esperado = sistema
                    if reporte.so.value != esperado:
                        raise SmokeError(
                            f"so={reporte.so.value}, se esperaba {esperado}"
                        )
                    return esperado, time.monotonic() - inicio
                except HTTPError as error:
                    raise SmokeError(
                        f"GET snapshot devolvió HTTP {error.code}"
                    ) from error
                except (URLError, ConnectionRefusedError, TimeoutError):
                    time.sleep(0.25)

            raise SmokeError("sin respuesta 200 válida en 90 s")
        except SmokeError as error:
            detalle = _log_proceso(log_path)
            if detalle:
                raise SmokeError(f"{error}\nLog del binario:\n{detalle}") from error
            raise
        finally:
            if proceso is not None:
                hay_error_original = sys.exc_info()[0] is not None
                try:
                    _detener(proceso, log_path)
                except Exception as error:
                    if hay_error_original:
                        print(
                            f"no se pudo detener el proceso: {error}", file=sys.stderr
                        )
                    else:
                        raise


def main() -> int:
    if len(sys.argv) != 2:
        print(f"uso: {Path(sys.argv[0]).name} <ruta_ejecutable>", file=sys.stderr)
        return 1

    try:
        sistema, segundos = ejecutar(Path(sys.argv[1]))
    except (OSError, SmokeError, ValueError) as error:
        print(f"smoke binario: {error}", file=sys.stderr)
        return 1

    print(f"smoke binario: so={sistema}, snapshot 200 en {segundos:.2f} s")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
