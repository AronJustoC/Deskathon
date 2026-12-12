"""GET /api/v1/harnesses y POST /api/v1/analisis con adaptador y `which` falsos."""

from __future__ import annotations

from fastapi.testclient import TestClient
from test_snapshot import MAQUINA, SensorFalso

from companion.api.app import crear_app
from companion.application.ports import RespuestaAgente
from companion.contract.analisis_v1 import AnalisisV1, PropuestaAgente
from companion.contract.report_v1 import Accion, ReportV1

PROPUESTA = PropuestaAgente(
    recomendacion_id="r1", accion=Accion.RENICE, justificacion="alto uso", orden=1
)


class AgenteFalso:
    def __init__(self, respuesta: RespuestaAgente) -> None:
        self.respuesta = respuesta
        self.snapshots: list[ReportV1] = []

    def analizar(self, snapshot: ReportV1) -> RespuestaAgente:
        self.snapshots.append(snapshot)
        return self.respuesta


def _cliente(agente: AgenteFalso, which=lambda _: None) -> TestClient:
    return TestClient(
        crear_app(
            SensorFalso(), MAQUINA, registro={"falso": lambda: agente}, which=which
        )
    )


def _post(c: TestClient, harness: str = "falso", **cuerpo: object):
    return c.post("/api/v1/analisis", json={"harness": harness, **cuerpo})


def test_harnesses_usa_which_inyectado() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[]))
    c = _cliente(agente, which=lambda n: "/bin/falso" if n == "falso" else None)
    assert c.get("/api/v1/harnesses").json() == [
        {"nombre": "falso", "disponible": True}
    ]
    c = _cliente(agente)
    assert c.get("/api/v1/harnesses").json() == [
        {"nombre": "falso", "disponible": False}
    ]


def test_analisis_sin_consentimiento_400() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[]))
    assert _post(_cliente(agente), consentimiento=False).status_code == 400
    assert agente.snapshots == []


def test_analisis_consentimiento_ausente_o_no_booleano_400() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[]))
    c = _cliente(agente)
    assert c.post("/api/v1/analisis", json={"harness": "falso"}).status_code == 400
    assert _post(c, consentimiento="true").status_code == 400
    assert _post(c, consentimiento=1).status_code == 400
    assert agente.snapshots == []


def test_analisis_harness_desconocido_404() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[]))
    r = _post(_cliente(agente), harness="nada", consentimiento=True)
    assert r.status_code == 404


def test_analisis_error_del_agente_502() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[], error="tiempo agotado"))
    r = _post(_cliente(agente), consentimiento=True)
    assert r.status_code == 502
    assert r.json() == {"error": "error_agente", "detalle": "tiempo agotado"}


def test_analisis_ok_200_con_propuestas() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[PROPUESTA]))
    r = _post(_cliente(agente), consentimiento=True)
    assert r.status_code == 200
    analisis = AnalisisV1.model_validate(r.json())
    assert analisis.harness == "falso"
    assert analisis.propuestas == [PROPUESTA]
    assert r.json()["schema"] == "analisis@1"
    assert len(agente.snapshots) == 1
