"""Arranque local: escucha solo en 127.0.0.1. El machine_id vive en ~/.config/companion/machine_id."""

import uvicorn

from companion.adapters.machine_id_archivo import cargar_o_crear
from companion.adapters.sensor_psutil import PsutilSensor
from companion.api.app import crear_app

uvicorn.run(crear_app(PsutilSensor(), cargar_o_crear()), host="127.0.0.1", port=8765)
