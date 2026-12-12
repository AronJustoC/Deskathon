"""GET /api/v1/stream (SSE) con un SensorPort falso."""

from __future__ import annotations

from fastapi.testclient import TestClient
from test_snapshot import MAQUINA, SensorFalso

from companion.api.app import crear_app
from companion.contract.api_v1 import ErrorBody
from companion.contract.report_v1 import ReportV1


def test_stream_emite_snapshots() -> None:
    client = TestClient(
        crear_app(SensorFalso(), MAQUINA, intervalo_stream=0.01),
        base_url="http://127.0.0.1:8765",
    )
    eventos: list[dict[str, str]] = []
    with client.stream("GET", "/api/v1/stream") as r:
        assert r.status_code == 200
        assert r.headers["content-type"].startswith("text/event-stream")
        assert r.headers["cache-control"] == "no-cache"
        actual: dict[str, str] = {}
        for linea in r.iter_lines():
            if linea == "":
                if actual:
                    eventos.append(actual)
                    actual = {}
                if len(eventos) == 2:
                    break
            elif ": " in linea:
                k, v = linea.split(": ", 1)
                actual[k] = v
    assert [e["event"] for e in eventos] == ["snapshot", "snapshot"]
    reportes = []
    for e in eventos:
        assert '"schema":"report@1"' in e["data"].replace(" ", "")
        assert "schema_" not in e["data"]
        reportes.append(ReportV1.model_validate_json(e["data"]))
    assert reportes[0].report_id != reportes[1].report_id
    for rep in reportes:
        assert rep.recomendaciones is None
        assert rep.no_disponible["recomendaciones"] == "solo_en_snapshot"


def test_stream_so_no_soportado(monkeypatch) -> None:
    monkeypatch.setattr("companion.api.app.platform.system", lambda: "Plan9")
    r = TestClient(
        crear_app(SensorFalso(), MAQUINA), base_url="http://127.0.0.1:8765"
    ).get("/api/v1/stream")
    assert r.status_code == 501
    assert ErrorBody.model_validate(r.json()).error.codigo.value == "no_implementado"
