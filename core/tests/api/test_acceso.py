"""Host y Origin: DNS rebinding y CSRF contra la API local (H7 D1)."""

from __future__ import annotations

from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from companion.adapters.cuarentena_fs import FsQuarantine
from companion.api.app import crear_app
from companion.application.ports import (
    LecturaCpu,
    LecturaDisco,
    LecturaProcesos,
    LecturaRam,
)
from companion.contract.api_v1 import ErrorBody

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
RESTORE = {"id_cuarentena": "x"}


class SensorFalso:
    def cpu(self) -> LecturaCpu:
        return LecturaCpu(23.5, 8)

    def ram(self) -> LecturaRam:
        return LecturaRam(9_000, 16_000)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(120_000, 512_000, "/")

    def procesos_top(self, n: int) -> LecturaProcesos:
        return LecturaProcesos(0, [])


def _cliente(tmp_path: Path) -> TestClient:
    app = crear_app(
        SensorFalso(),
        MAQUINA,
        cuarentena=FsQuarantine(tmp_path / "cuarentena"),
    )
    return TestClient(app, base_url="http://127.0.0.1:8765")


def _codigo(response) -> str:
    return ErrorBody.model_validate(response.json()).error.codigo


def test_host_permitido(tmp_path: Path) -> None:
    client = _cliente(tmp_path)
    assert client.get("/api/v1/snapshot").status_code == 200
    r = client.get("/api/v1/snapshot", headers={"host": "localhost:5173"})
    assert r.status_code == 200


def test_host_ajeno_denegado(tmp_path: Path) -> None:
    r = _cliente(tmp_path).get("/api/v1/snapshot", headers={"host": "evil.com"})
    assert r.status_code == 403
    assert _codigo(r) == "acceso_denegado"


def test_origin_ajeno_denegado_en_post(tmp_path: Path) -> None:
    r = _cliente(tmp_path).post(
        "/api/v1/restore", json=RESTORE, headers={"origin": "http://evil.com"}
    )
    assert r.status_code == 403
    assert _codigo(r) == "acceso_denegado"


def test_origin_local_o_ausente_pasa_en_post(tmp_path: Path) -> None:
    client = _cliente(tmp_path)
    r = client.post(
        "/api/v1/restore", json=RESTORE, headers={"origin": "http://127.0.0.1:8765"}
    )
    assert r.status_code == 404
    assert _codigo(r) == "elemento_no_encontrado"
    assert client.post("/api/v1/restore", json=RESTORE).status_code == 404


@pytest.mark.parametrize(
    "origen",
    [
        "http://localhost:3000",
        "http://127.0.0.1:9999",
        "https://127.0.0.1:8765",
        "null",
        "http://localhost:5173",
    ],
)
def test_origin_no_exacto_denegado_en_post(tmp_path: Path, origen: str) -> None:
    r = _cliente(tmp_path).post(
        "/api/v1/restore", json=RESTORE, headers={"origin": origen}
    )
    assert r.status_code == 403
    assert _codigo(r) == "acceso_denegado"


def test_crear_app_local_dev_habilita_vite(monkeypatch) -> None:
    from companion.api.__main__ import _origenes

    monkeypatch.delenv("PENGUIN_OPS_DEV", raising=False)
    assert _origenes() == {"http://127.0.0.1:8765", "http://localhost:8765"}
    monkeypatch.setenv("PENGUIN_OPS_DEV", "1")
    assert "http://localhost:5173" in _origenes()
    assert "http://127.0.0.1:5173" in _origenes()


def test_origin_ajeno_denegado_en_get(tmp_path: Path) -> None:
    client = _cliente(tmp_path)
    for ruta in ("/api/v1/snapshot", "/api/v1/stream"):
        r = client.get(ruta, headers={"origin": "http://evil.com"})
        assert r.status_code == 403, ruta
        assert _codigo(r) == "acceso_denegado", ruta
    ok = client.get("/api/v1/snapshot", headers={"origin": "http://127.0.0.1:8765"})
    assert ok.status_code == 200


def test_endpoints_nuevos_protegidos(tmp_path: Path) -> None:
    client = _cliente(tmp_path)
    ajeno = {"origin": "http://evil.com"}
    cuerpo = {"harness": "x", "consentimiento": True}
    for ruta, metodo, kw in [
        ("/api/v1/analisis", "post", {"json": cuerpo, "headers": ajeno}),
        ("/api/v1/renice", "post", {"json": {}, "headers": ajeno}),
        ("/api/v1/harnesses", "get", {"headers": {"host": "evil.com"}}),
        ("/api/v1/analisis/abc", "get", {"headers": {"host": "evil.com"}}),
    ]:
        r = getattr(client, metodo)(ruta, **kw)
        assert r.status_code == 403, ruta
        assert _codigo(r) == "acceso_denegado", ruta
    assert client.get("/api/v1/harnesses").status_code == 200
    assert client.get("/api/v1/analisis/abc").status_code == 404
