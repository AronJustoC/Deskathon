"""Arranque local: escucha solo en 127.0.0.1."""

from __future__ import annotations

import os
import sys
from pathlib import Path

import uvicorn
from fastapi import FastAPI

from companion.adapters.auditoria_jsonl import (
    AuditoriaJsonl,
    ruta_auditoria_por_defecto,
)
from companion.adapters.cierre_psutil import PsutilCierre
from companion.adapters.cuarentena_fs import (
    FsQuarantine,
    raiz_cuarentena_por_defecto,
)
from companion.adapters.dependientes_psutil import PsutilDependientes
from companion.adapters.fs_escaner import FsDirectoryScanner, FsPathResolver
from companion.adapters.inspector_psutil import PsutilInspector
from companion.adapters.machine_id_archivo import cargar_o_crear
from companion.adapters.ocupacion_fs import FsOcupacionDisco
from companion.adapters.prioridad_psutil import PsutilPrioridad
from companion.adapters.sensor_psutil import PsutilSensor
from companion.api.app import crear_app
from companion.api.registro_harnesses import REGISTRO


def _dir_ui() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys._MEIPASS) / "ui"
    return Path(__file__).resolve().parents[4] / "ui" / "dist"


def _origenes() -> frozenset[str]:
    origenes = {"http://127.0.0.1:8765", "http://localhost:8765"}
    if os.environ.get("PENGUIN_OPS_DEV") == "1":
        origenes |= {"http://localhost:5173", "http://127.0.0.1:5173"}
    return frozenset(origenes)


def crear_app_local() -> FastAPI:
    home = Path.home()
    return crear_app(
        PsutilSensor(),
        cargar_o_crear(),
        FsDirectoryScanner(),
        FsPathResolver(),
        PsutilInspector(),
        FsQuarantine(raiz_cuarentena_por_defecto(home)),
        ocupacion=FsOcupacionDisco(),
        home=str(home),
        dir_ui=_dir_ui(),
        prioridad=PsutilPrioridad(),
        registro=REGISTRO,
        dependientes=PsutilDependientes(),
        cierre=PsutilCierre(),
        auditoria=AuditoriaJsonl(ruta_auditoria_por_defecto(home)),
        hosts_permitidos=frozenset({"127.0.0.1", "localhost"}),
        origenes_permitidos=_origenes(),
    )


if __name__ == "__main__":
    uvicorn.run(
        crear_app_local(),
        host="127.0.0.1",
        port=8765,
        timeout_graceful_shutdown=2,
    )
