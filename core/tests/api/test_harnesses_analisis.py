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
        self.cancelar: threading.Event | None = None
        self.recibio_cancelar = threading.Event()

    def analizar(
        self, snapshot: ReportV1, cancelar: threading.Event | None = None
    ) -> RespuestaAgente:
        self.snapshots.append(snapshot)
        self.cancelar = cancelar
        self.recibio_cancelar.set()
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


def test_delete_pendiente_cancela_y_avisa_al_agente() -> None:
    bloqueo = threading.Event()
    agente = AgenteFalso(RespuestaAgente(propuestas=[PROPUESTA]), bloqueo=bloqueo)
    c = _cliente(agente)
    id_job = _post(c, consentimiento=True).json()["id"]
    assert agente.recibio_cancelar.wait(timeout=5)
    r = c.delete(f"/api/v1/analisis/{id_job}")
    assert r.status_code == 200
    assert r.json() == {
        "id": id_job,
        "estado": "cancelado",
        "analisis": None,
        "detalle": None,
    }
    assert agente.cancelar is not None and agente.cancelar.is_set()
    # el hilo termina "bien" después, pero no pisa el estado cancelado
    bloqueo.set()
    time.sleep(0.2)
    cuerpo = c.get(f"/api/v1/analisis/{id_job}").json()
    assert cuerpo["estado"] == "cancelado" and cuerpo["analisis"] is None


def test_delete_inexistente_404() -> None:
    c = _cliente(AgenteFalso(RespuestaAgente(propuestas=[])))
    r = c.delete("/api/v1/analisis/no-existe")
    assert r.status_code == 404
    assert r.json()["error"]["codigo"] == "elemento_no_encontrado"


def test_delete_terminado_no_cambia_el_estado() -> None:
    c = _cliente(AgenteFalso(RespuestaAgente(propuestas=[PROPUESTA])))
    id_job = _post(c, consentimiento=True).json()["id"]
    assert _esperar(c, id_job)["estado"] == "listo"
    r = c.delete(f"/api/v1/analisis/{id_job}")
    assert r.status_code == 200 and r.json()["estado"] == "listo"
    assert r.json()["analisis"] is not None
    assert c.get(f"/api/v1/analisis/{id_job}").json()["estado"] == "listo"


def test_tercer_post_con_dos_pendientes_da_429_y_cancelar_libera() -> None:
    bloqueo = threading.Event()
    c = _cliente(AgenteFalso(RespuestaAgente(propuestas=[]), bloqueo=bloqueo))
    try:
        ids = [_post(c, consentimiento=True).json()["id"] for _ in range(2)]
        r = _post(c, consentimiento=True)
        assert r.status_code == 429
        assert r.json()["error"]["codigo"] == "limite_alcanzado"
        c.delete(f"/api/v1/analisis/{ids[0]}")
        assert _post(c, consentimiento=True).status_code == 202
    finally:
        bloqueo.set()
