"""Arranque local: escucha solo en 127.0.0.1."""

from __future__ import annotations

import os
import platform
from pathlib import Path

import uvicorn
from fastapi import FastAPI

from companion.adapters.cuarentena_fs import FsQuarantine
from companion.adapters.fs_escaner import FsDirectoryScanner, FsPathResolver
from companion.adapters.inspector_psutil import PsutilInspector
from companion.adapters.machine_id_archivo import cargar_o_crear
from companion.adapters.sensor_psutil import PsutilSensor
from companion.api.app import crear_app


def raiz_cuarentena_por_defecto(
    home: Path | None = None, sistema: str | None = None
) -> Path:
    home = home or Path.home()
    sistema = sistema or platform.system()
    if sistema == "Linux":
        return Path(os.environ.get("XDG_DATA_HOME", home / ".local/share")) / (
            "companion/cuarentena"
        )
    if sistema == "Windows":
        return Path(os.environ.get("LOCALAPPDATA", home / "AppData/Local")) / (
            "companion/cuarentena"
        )
    if sistema == "Darwin":
        return home / "Library/Application Support/companion/cuarentena"
    return home / ".local/share/companion/cuarentena"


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
    uvicorn.run(crear_app_local(), host="127.0.0.1", port=8765)
