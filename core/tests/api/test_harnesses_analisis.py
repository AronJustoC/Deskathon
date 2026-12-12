"""GET /api/v1/harnesses y jobs de /api/v1/analisis con adaptador y `which` falsos."""

from __future__ import annotations

import threading
import time

from fastapi.testclient import TestClient
from test_snapshot import MAQUINA, SensorFalso

from companion.adapters.agente_agy import AdaptadorAgy
from companion.adapters.agente_cli import AdaptadorClaude
from companion.adapters.agente_codex import AdaptadorCodex
from companion.adapters.agente_gemini import AdaptadorGemini
from companion.api.app import crear_app
from companion.api.registro_harnesses import REGISTRO
from companion.application.ports import RespuestaAgente
from companion.contract.analisis_v1 import AnalisisV1, PropuestaAgente
from companion.contract.report_v1 import Accion, ReportV1

PROPUESTA = PropuestaAgente(
    recomendacion_id="r1", accion=Accion.RENICE, justificacion="alto uso", orden=1
)


class AgenteFalso:
    def __init__(
        self,
        respuesta: RespuestaAgente,
        bloqueo: threading.Event | None = None,
        excepcion: Exception | None = None,
    ) -> None:
        self.respuesta = respuesta
        self.bloqueo = bloqueo
        self.excepcion = excepcion
        self.snapshots: list[ReportV1] = []

    def analizar(self, snapshot: ReportV1) -> RespuestaAgente:
        self.snapshots.append(snapshot)
        if self.bloqueo is not None:
            self.bloqueo.wait(timeout=5)
        if self.excepcion is not None:
            raise self.excepcion
        return self.respuesta


def _cliente(agente: AgenteFalso, which=lambda _: None) -> TestClient:
    return TestClient(
        crear_app(
            SensorFalso(), MAQUINA, registro={"falso": lambda: agente}, which=which
        ),
        base_url="http://127.0.0.1:8765",
    )


def _post(c: TestClient, harness: str = "falso", **cuerpo: object):
    return c.post("/api/v1/analisis", json={"harness": harness, **cuerpo})


def _esperar(c: TestClient, id_job: str) -> dict:
    """Consulta hasta que el job deje de estar pendiente."""
    for _ in range(100):
        cuerpo = c.get(f"/api/v1/analisis/{id_job}").json()
        if cuerpo["estado"] != "pendiente":
            return cuerpo
        time.sleep(0.02)
    raise AssertionError("el job sigue pendiente")


def test_registro_de_composicion_con_los_cuatro_harness() -> None:
    assert REGISTRO == {
        "claude": AdaptadorClaude,
        "codex": AdaptadorCodex,
        "gemini": AdaptadorGemini,
        "agy": AdaptadorAgy,
    }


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


def test_get_id_desconocido_404() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[]))
    assert _cliente(agente).get("/api/v1/analisis/no-existe").status_code == 404


def test_post_202_y_pendiente_hasta_que_termina() -> None:
    bloqueo = threading.Event()
    agente = AgenteFalso(RespuestaAgente(propuestas=[PROPUESTA]), bloqueo=bloqueo)
    c = _cliente(agente)
    r = _post(c, consentimiento=True)
    assert r.status_code == 202
    cuerpo = r.json()
    assert cuerpo["estado"] == "pendiente" and cuerpo["id"]
    pendiente = c.get(f"/api/v1/analisis/{cuerpo['id']}")
    assert pendiente.status_code == 200
    assert pendiente.json() == {
        "id": cuerpo["id"],
        "estado": "pendiente",
        "analisis": None,
        "detalle": None,
    }
    bloqueo.set()
    listo = _esperar(c, cuerpo["id"])
    assert listo["estado"] == "listo" and listo["detalle"] is None
    analisis = AnalisisV1.model_validate(listo["analisis"])
    assert analisis.harness == "falso"
    assert analisis.propuestas == [PROPUESTA]
    assert listo["analisis"]["schema"] == "analisis@1"
    assert len(agente.snapshots) == 1


def test_error_del_agente_sale_por_get_como_error() -> None:
    agente = AgenteFalso(RespuestaAgente(propuestas=[], error="tiempo agotado"))
    c = _cliente(agente)
    id_job = _post(c, consentimiento=True).json()["id"]
    cuerpo = _esperar(c, id_job)
    assert cuerpo["estado"] == "error"
    assert cuerpo["detalle"] == "tiempo agotado"
    assert cuerpo["analisis"] is None


def test_excepcion_en_el_hilo_deja_estado_error() -> None:
    agente = AgenteFalso(
        RespuestaAgente(propuestas=[]), excepcion=RuntimeError("explotó")
    )
    c = _cliente(agente)
    id_job = _post(c, consentimiento=True).json()["id"]
    cuerpo = _esperar(c, id_job)
    assert cuerpo["estado"] == "error"
    assert "explotó" in cuerpo["detalle"]
    # el servidor sigue vivo
    assert c.get("/api/v1/harnesses").status_code == 200
