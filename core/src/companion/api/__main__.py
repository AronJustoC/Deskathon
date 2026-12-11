"""Arranque local: escucha solo en 127.0.0.1. COMPANION_MACHINE_ID es obligatorio."""

import os
from uuid import UUID

import uvicorn

from companion.adapters.sensor_psutil import PsutilSensor
from companion.api.app import crear_app

raw = os.environ.get("COMPANION_MACHINE_ID")
if not raw:
    raise SystemExit("Falta la variable de entorno COMPANION_MACHINE_ID (UUID).")

uvicorn.run(crear_app(PsutilSensor(), UUID(raw)), host="127.0.0.1", port=8765)
