"""La UI se sirve sin interferir con las rutas de la API."""

from __future__ import annotations

from pathlib import Path
from uuid import UUID

from fastapi.testclient import TestClient

from companion.api.app import crear_app
from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
)

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")


class SensorFalso:
    def procesos_detalle(self):
        return []

    def swap(self):
        return None

    def psi(self):
        return None

    def zram(self):
        return []

    def cpu(self) -> LecturaCpu:
        return LecturaCpu(porcentaje=23.5, nucleos=8)

    def ram(self) -> LecturaRam:
        return LecturaRam(usado_bytes=9_000, total_bytes=16_000)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(libre_bytes=120_000, total_bytes=512_000, punto_montaje="/")

    def procesos_top(self, n: int) -> LecturaProcesos:
        return LecturaProcesos(
            total=1,
            top=[
                LecturaProceso(
                    pid=10,
                    nombre="chrome",
                    cpu_porcentaje=5.0,
                    memoria_bytes=1024,
                    create_time=1.0,
                )
            ],
        )


def test_ui_estatica_y_api_son_accesibles(tmp_path: Path) -> None:
    (tmp_path / "index.html").write_text('<div id="root"></div>', encoding="utf-8")
    cliente = TestClient(
        crear_app(SensorFalso(), MAQUINA, dir_ui=tmp_path),
        base_url="http://127.0.0.1:8765",
    )

    ui = cliente.get("/")
    assert ui.status_code == 200
    assert '<div id="root">' in ui.text

    snapshot = cliente.get("/api/v1/snapshot")
    assert snapshot.status_code == 200
    assert snapshot.json()["schema"] == "report@1"


def test_rutas_de_pagina_sirven_index_sin_tapar_la_api(tmp_path: Path) -> None:
    (tmp_path / "index.html").write_text('<div id="root"></div>', encoding="utf-8")
    cliente = TestClient(
        crear_app(SensorFalso(), MAQUINA, dir_ui=tmp_path),
        base_url="http://127.0.0.1:8765",
    )

    for ruta in ("/estado", "/analisis", "/liberar", "/liberar/"):
        r = cliente.get(ruta)
        assert r.status_code == 200, ruta
        assert '<div id="root">' in r.text

    assert cliente.get("/otra").status_code == 404
    assert cliente.get("/api/v1/snapshot").json()["schema"] == "report@1"
    assert cliente.get("/api/v1/analisis/x").status_code == 404
    assert "root" not in cliente.get("/api/v1/analisis/x").text


def test_sin_dir_ui_la_raiz_da_404() -> None:
    cliente = TestClient(
        crear_app(SensorFalso(), MAQUINA), base_url="http://127.0.0.1:8765"
    )

    assert cliente.get("/").status_code == 404
