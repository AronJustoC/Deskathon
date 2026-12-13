"""U5: /api/v1/liberacion/{analisis,cerrar,renice,auditoria}."""

from __future__ import annotations

import json
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import ClassVar
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from companion.adapters.auditoria_jsonl import AuditoriaJsonl
from companion.adapters.prioridad_psutil import PsutilPrioridad
from companion.api.app import VIGENCIA_ANALISIS_S, crear_app
from companion.application.errores import ErrorAplicacion
from companion.application.ports import (
    LecturaCpu,
    LecturaDependientes,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
    ResultadoCierre,
    ResultadoRenice,
)
from companion.contract.api_v1 import CodigoError, ErrorBody
from companion.contract.liberacion_v1 import (
    AuditoriaSalida,
    CerrarSalida,
    Dependiente,
    JobLiberacionSalida,
    ReniceLiberacionSalida,
)
from companion.contract.report_v1 import ReportV1

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
CT = datetime(2026, 1, 1, tzinfo=UTC)
# 7 procesos: el top 5 por RAM son los pids 1007..1003; el 1001 y el 1002 quedan fuera.
PROCESOS = [LecturaProceso(1000 + i, f"p{i}", 50.0, i * 100, CT) for i in range(1, 8)]


class Sensor:
    def cpu(self):
        return LecturaCpu(10.0, 4)

    def ram(self):
        return LecturaRam(1, 2)

    def disco(self):
        return LecturaDisco(1, 2, "/")

    def procesos_top(self, n: int):
        return LecturaProcesos(len(PROCESOS), PROCESOS[:n])

    def procesos_detalle(self):
        return []

    def swap(self):
        return None

    def psi(self):
        return None

    def zram(self):
        return []


class Agente:
    """Explica los pids dados (por defecto, los 5 del top) con create_time correcto."""

    pids: ClassVar[list[int]] = [1007, 1006, 1005, 1004, 1003]

    def consultar(self, prompt: str, cancelar=None) -> str:
        return json.dumps(
            {
                "procesos": [
                    {
                        "pid": pid,
                        "create_time": CT.isoformat(),
                        "que_es": "x",
                        "si_se_baja": "y",
                        "si_se_cierra": "z",
                        "riesgo": "alto",
                    }
                    for pid in self.pids
                ]
            }
        )


class AgenteSinConsulta:
    def analizar(self, snapshot, cancelar=None):
        raise AssertionError


class Deps:
    def dependientes(self, pid, create_time):
        return LecturaDependientes(
            [Dependiente(pid=1, nombre="init", relacion="padre")]
        )


class Cierre:
    def __init__(self, error: ErrorAplicacion | None = None) -> None:
        self.llamadas: list[tuple[int, datetime]] = []
        self.error = error

    def cerrar(self, pid, create_time, espera_s):
        self.llamadas.append((pid, create_time))
        if self.error:
            raise self.error
        return ResultadoCierre(terminado=True)


class Prioridad:
    def __init__(self, error: ErrorAplicacion | None = None) -> None:
        self.llamadas: list[tuple[int, datetime, int]] = []
        self.error = error

    def renice(self, pid, create_time, nice_nuevo):
        self.llamadas.append((pid, create_time, nice_nuevo))
        if self.error:
            raise self.error
        return ResultadoRenice(0, nice_nuevo)


class Reloj:
    def __init__(self) -> None:
        self.t = 0.0

    def __call__(self) -> float:
        return self.t


class Cliente:
    def __init__(
        self,
        tmp_path: Path,
        cierre: Cierre | None = None,
        registro=None,
        prioridad=None,
        sensor=None,
    ):
        self.cierre = cierre or Cierre()
        self.prioridad = prioridad if prioridad is not None else Prioridad()
        self.reloj = Reloj()
        self.auditoria = AuditoriaJsonl(tmp_path / "auditoria.jsonl")
        app = crear_app(
            sensor or Sensor(),
            MAQUINA,
            registro=registro or {"falso": Agente},
            dependientes=Deps(),
            cierre=self.cierre,
            prioridad=self.prioridad,
            auditoria=self.auditoria,
            reloj=self.reloj,
        )
        self.http = TestClient(app, base_url="http://127.0.0.1:8765")

    def analizar(self, recurso="ram", harness="falso"):
        return self.http.post(
            "/api/v1/liberacion/analisis",
            json={"harness": harness, "recurso": recurso, "consentimiento": True},
        )

    def esperar(self, id_job: str) -> JobLiberacionSalida:
        for _ in range(100):
            j = JobLiberacionSalida.model_validate(
                self.http.get(f"/api/v1/liberacion/analisis/{id_job}").json()
            )
            if j.estado != "pendiente":
                return j
            time.sleep(0.05)
        raise AssertionError("el job no terminó")

    def analisis_listo(self, **kw) -> str:
        r = self.analizar(**kw)
        assert r.status_code == 202
        id_job = r.json()["id"]
        assert self.esperar(id_job).estado == "listo"
        return id_job

    def cerrar(self, id_job, pid=1007, **extra):
        return self.http.post(
            "/api/v1/liberacion/cerrar",
            json={"id_analisis": id_job, "pid": pid, "confirmacion": True, **extra},
        )

    def renice(self, id_job, pid=1007, **extra):
        return self.http.post(
            "/api/v1/liberacion/renice",
            json={"id_analisis": id_job, "pid": pid, "confirmacion": True, **extra},
        )


@pytest.fixture
def c(tmp_path: Path) -> Cliente:
    return Cliente(tmp_path)


def test_analisis_devuelve_202_y_termina_con_el_top_5_por_ram(c: Cliente):
    r = c.analizar()
    assert r.status_code == 202 and r.json()["estado"] == "pendiente"
    j = c.esperar(r.json()["id"])
    assert j.estado == "listo" and j.analisis is not None
    assert [p.pid for p in j.analisis.procesos] == [1007, 1006, 1005, 1004, 1003]
    assert j.analisis.procesos[0].dependientes == [
        Dependiente(pid=1, nombre="init", relacion="padre")
    ]


def test_analisis_sin_consentimiento_da_400(c: Cliente):
    r = c.http.post(
        "/api/v1/liberacion/analisis", json={"harness": "falso", "recurso": "ram"}
    )
    assert r.status_code == 400


def test_analisis_harness_desconocido_404_y_sin_servicio_501(
    c: Cliente, tmp_path: Path
):
    assert c.analizar(harness="nope").status_code == 404
    sin = TestClient(
        crear_app(Sensor(), MAQUINA, registro={"falso": Agente}),
        base_url="http://127.0.0.1:8765",
    )
    r = sin.post(
        "/api/v1/liberacion/analisis",
        json={"harness": "falso", "recurso": "ram", "consentimiento": True},
    )
    assert r.status_code == 501


def test_harness_sin_consulta_libre_termina_en_error(tmp_path: Path):
    c = Cliente(tmp_path, registro={"viejo": AgenteSinConsulta})
    j = c.esperar(c.analizar(harness="viejo").json()["id"])
    assert j.estado == "error"


def test_pid_fuera_del_top_en_la_salida_de_la_ia_se_descarta(c: Cliente, monkeypatch):
    monkeypatch.setattr(Agente, "pids", [1001, 1007])  # 1001 no está en el top 5
    j = c.esperar(c.analizar().json()["id"])
    assert j.analisis is not None
    assert [p.pid for p in j.analisis.procesos] == [1007]


def test_cerrar_sin_analisis_vigente_da_409_y_no_actua(c: Cliente):
    r = c.cerrar("no-existe")
    assert r.status_code == 409
    assert (
        ErrorBody.model_validate(r.json()).error.codigo is CodigoError.PROCESO_CAMBIADO
    )
    assert c.cierre.llamadas == []


def test_cerrar_pid_que_no_esta_en_el_analisis_da_409(c: Cliente):
    id_job = c.analisis_listo()
    assert c.cerrar(id_job, pid=1001).status_code == 409
    assert c.cierre.llamadas == []


@pytest.mark.parametrize("extra", [{"confirmacion": False}, {"confirmacion": "si"}])
def test_cerrar_sin_confirmacion_da_400(c: Cliente, extra):
    id_job = c.analisis_listo()
    r = c.http.post(
        "/api/v1/liberacion/cerrar",
        json={"id_analisis": id_job, "pid": 1007, **extra},
    )
    assert r.status_code == 400
    assert (
        ErrorBody.model_validate(r.json()).error.codigo
        is CodigoError.ACCION_NO_CONFIRMADA
    )
    r = c.http.post(
        "/api/v1/liberacion/cerrar", json={"id_analisis": id_job, "pid": 1007}
    )
    assert r.status_code == 400
    assert c.cierre.llamadas == []


def test_cerrar_con_analisis_vigente_actua_con_el_create_time_del_analisis(c: Cliente):
    id_job = c.analisis_listo()
    r = c.cerrar(id_job)
    assert r.status_code == 200
    s = CerrarSalida.model_validate(r.json())
    assert (s.pid, s.senal, s.terminado) == (1007, "SIGTERM", True)
    assert c.cierre.llamadas == [(1007, CT)]


def test_analisis_vencido_ya_no_permite_cerrar(c: Cliente):
    id_job = c.analisis_listo()
    c.reloj.t = VIGENCIA_ANALISIS_S + 1
    assert c.cerrar(id_job).status_code == 409
    assert c.cierre.llamadas == []


def test_rechazo_del_adaptador_se_traduce_y_se_audita(tmp_path: Path):
    error = ErrorAplicacion(CodigoError.ACCESO_DENEGADO, "otro usuario")
    c = Cliente(tmp_path, Cierre(error))
    r = c.cerrar(c.analisis_listo())
    assert r.status_code == 403
    assert [e.resultado for e in c.auditoria.ultimas(5)] == [
        "rechazado:acceso_denegado"
    ]


def test_auditoria_lista_las_acciones_mas_recientes_primero(c: Cliente):
    id_job = c.analisis_listo()
    c.cerrar(id_job, pid=1007)
    c.cerrar(id_job, pid=1006)
    r = c.http.get("/api/v1/liberacion/auditoria?limite=1")
    assert r.status_code == 200
    entradas = AuditoriaSalida.model_validate(r.json()).entradas
    assert len(entradas) == 1
    e = entradas[0]
    assert (e.pid, e.accion, e.recurso, e.resultado, e.riesgo) == (
        1006, "cerrar_proceso", "ram", "terminado", "alto",
    )  # fmt: skip
    assert e.dependientes == [Dependiente(pid=1, nombre="init", relacion="padre")]
    assert c.http.get("/api/v1/liberacion/auditoria?limite=0").status_code == 422


def test_auditoria_y_cierre_sin_servicio_dan_501():
    cli = TestClient(crear_app(Sensor(), MAQUINA), base_url="http://127.0.0.1:8765")
    assert cli.get("/api/v1/liberacion/auditoria").status_code == 501
    r = cli.post(
        "/api/v1/liberacion/cerrar",
        json={"id_analisis": "x", "pid": 1, "confirmacion": True},
    )
    assert r.status_code == 501


def test_renice_queda_auditado_con_prioridad_anterior_y_nueva(tmp_path: Path):
    class Prioridad:
        def renice(self, pid, create_time, nice_nuevo):
            return ResultadoRenice(0, nice_nuevo)

    class SensorCpu(Sensor):
        def procesos_top(self, n):
            return LecturaProcesos(1, [LecturaProceso(4242, "ffmpeg", 95.0, 1, CT)])

    auditoria = AuditoriaJsonl(tmp_path / "a.jsonl")
    cli = TestClient(
        crear_app(SensorCpu(), MAQUINA, prioridad=Prioridad(), auditoria=auditoria),
        base_url="http://127.0.0.1:8765",
    )
    informe = ReportV1.model_validate(cli.get("/api/v1/snapshot").json())
    rec = informe.recomendaciones_sistema[0].id
    r = cli.post("/api/v1/renice", json={"id_recomendacion": rec, "confirmacion": True})
    assert r.status_code == 200
    (e,) = auditoria.ultimas(5)
    assert (e.accion, e.recurso, e.pid, e.prioridad_anterior, e.prioridad_nueva) == (
        "renice", "cpu", 4242, 0, 10,
    )  # fmt: skip


def test_liberacion_renice_aplica_con_el_create_time_del_analisis_y_audita(
    c: Cliente, monkeypatch
):
    # con CPU igual en todos, el top 5 por CPU son los pids 1001..1005
    monkeypatch.setattr(Agente, "pids", [1001, 1002])
    id_job = c.analisis_listo(recurso="cpu")
    r = c.renice(id_job, pid=1001)
    assert r.status_code == 200
    s = ReniceLiberacionSalida.model_validate(r.json())
    assert (s.pid, s.nombre, s.nice_anterior, s.nice_nuevo) == (1001, "p1", 0, 10)
    assert c.prioridad.llamadas == [(1001, CT, 10)]
    (e,) = c.auditoria.ultimas(5)
    assert (e.accion, e.recurso, e.pid, e.prioridad_anterior, e.prioridad_nueva) == (
        "renice", "cpu", 1001, 0, 10,
    )  # fmt: skip
    assert e.resultado == "ok"


@pytest.mark.parametrize("extra", [{"confirmacion": False}, {"confirmacion": "si"}])
def test_liberacion_renice_sin_confirmacion_da_400(c: Cliente, extra):
    id_job = c.analisis_listo()
    for cuerpo in (
        {"id_analisis": id_job, "pid": 1007, **extra},
        {"id_analisis": id_job, "pid": 1007},
    ):
        r = c.http.post("/api/v1/liberacion/renice", json=cuerpo)
        assert r.status_code == 400
        assert (
            ErrorBody.model_validate(r.json()).error.codigo
            is CodigoError.ACCION_NO_CONFIRMADA
        )
    assert c.prioridad.llamadas == []


def test_liberacion_renice_sin_analisis_vigente_o_vencido_da_409(c: Cliente):
    r = c.renice("no-existe")
    assert r.status_code == 409
    assert (
        ErrorBody.model_validate(r.json()).error.codigo is CodigoError.PROCESO_CAMBIADO
    )
    id_job = c.analisis_listo()
    c.reloj.t = VIGENCIA_ANALISIS_S + 1
    assert c.renice(id_job).status_code == 409
    assert c.prioridad.llamadas == []


def test_liberacion_renice_pid_fuera_del_analisis_da_409(c: Cliente):
    id_job = c.analisis_listo()
    assert c.renice(id_job, pid=1001).status_code == 409
    assert c.prioridad.llamadas == []


def test_liberacion_renice_rechazo_del_adaptador_se_traduce_y_se_audita(tmp_path: Path):
    error = ErrorAplicacion(CodigoError.ACCESO_DENEGADO, "otro usuario")
    c = Cliente(tmp_path, prioridad=Prioridad(error))
    assert c.renice(c.analisis_listo()).status_code == 403
    assert [e.resultado for e in c.auditoria.ultimas(5)] == [
        "rechazado:acceso_denegado"
    ]


def test_liberacion_renice_pid_1_se_rechaza_con_el_adaptador_real(
    tmp_path: Path, monkeypatch
):
    class SensorInit(Sensor):
        def procesos_top(self, n):
            return LecturaProcesos(1, [LecturaProceso(1, "init", 5.0, 1, CT)])

    monkeypatch.setattr(Agente, "pids", [1])
    c = Cliente(tmp_path, prioridad=PsutilPrioridad(), sensor=SensorInit())
    r = c.renice(c.analisis_listo(recurso="cpu"), pid=1)
    assert r.status_code == 403
    assert (
        ErrorBody.model_validate(r.json()).error.codigo is CodigoError.ACCESO_DENEGADO
    )
    assert [e.resultado for e in c.auditoria.ultimas(5)] == [
        "rechazado:acceso_denegado"
    ]


def test_liberacion_renice_sin_servicio_da_501():
    cli = TestClient(crear_app(Sensor(), MAQUINA), base_url="http://127.0.0.1:8765")
    r = cli.post(
        "/api/v1/liberacion/renice",
        json={"id_analisis": "x", "pid": 1, "confirmacion": True},
    )
    assert r.status_code == 501
