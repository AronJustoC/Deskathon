"""Arranque local: escucha solo en 127.0.0.1."""

from __future__ import annotations

from pathlib import Path

import uvicorn
from fastapi import FastAPI

from companion.adapters.cuarentena_fs import (
    FsQuarantine,
    raiz_cuarentena_por_defecto,
)
from companion.adapters.fs_escaner import FsDirectoryScanner, FsPathResolver
from companion.adapters.inspector_psutil import PsutilInspector
from companion.adapters.machine_id_archivo import cargar_o_crear
from companion.adapters.sensor_psutil import PsutilSensor
from companion.api.app import crear_app


def crear_app_local() -> FastAPI:
    home = Path.home()
    return crear_app(
        PsutilSensor(),
        cargar_o_crear(),
        FsDirectoryScanner(),
        FsPathResolver(),
        PsutilInspector(),
        FsQuarantine(raiz_cuarentena_por_defecto(home)),
        home=str(home),
    )


if __name__ == "__main__":
    uvicorn.run(
        crear_app_local(),
        host="127.0.0.1",
        port=8765,
        timeout_graceful_shutdown=2,
    )
