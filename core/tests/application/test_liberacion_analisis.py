"""U1: validación de la salida de la IA para liberación (top 5, create_time, dependientes)."""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta

from companion.application.liberacion_analisis import (
    analizar_liberacion,
    candidatos_top,
    construir_prompt,
    validar_salida_liberacion,
)
from companion.application.ports import LecturaDependientes, LecturaProceso
from companion.contract.liberacion_v1 import Dependiente

CT = datetime(2026, 1, 1, tzinfo=UTC)


def _proc(pid: int, mem: int, cpu: float = 1.0, ct: datetime | None = CT):
    return LecturaProceso(pid, f"p{pid}", cpu, mem, ct)


class Deps:
    def __init__(self, lectura: LecturaDependientes | None = None) -> None:
        self.lectura = lectura or LecturaDependientes(
            [Dependiente(pid=1, nombre="padre-real", relacion="padre")]
        )

    def dependientes(self, pid: int, create_time: datetime) -> LecturaDependientes:
        return self.lectura


def _expl(pid: int, ct: datetime = CT, **extra: object) -> dict[str, object]:
    return {
        "pid": pid,
        "create_time": ct.isoformat(),
        "que_es": "algo",
        "si_se_baja": "va más lento",
        "si_se_cierra": "se pierde el trabajo",
        "riesgo": "medio",
        **extra,
    }


def _texto(*items: dict[str, object]) -> str:
    return json.dumps({"procesos": list(items)})


TOP = [_proc(10, 900), _proc(11, 800), _proc(12, 700)]


def _validar(texto: str, deps: Deps | None = None):
    return validar_salida_liberacion(texto, TOP, "ram", "falso", deps or Deps())


def test_candidatos_top_son_cinco_ordenados_por_recurso_y_con_create_time():
    procs = [_proc(i, i * 10, cpu=100 - i) for i in range(1, 9)]
    procs.append(_proc(99, 10**9, ct=None))  # sin create_time: no revalidable
    assert [p.pid for p in candidatos_top(procs, "ram")] == [8, 7, 6, 5, 4]
    assert [p.pid for p in candidatos_top(procs, "cpu")] == [1, 2, 3, 4, 5]


def test_pid_fuera_del_top_se_descarta():
    r = _validar(_texto(_expl(10), _expl(777)))
    assert r.analisis is not None
    assert [p.pid for p in r.analisis.procesos] == [10]


def test_create_time_distinto_se_descarta():
    r = _validar(_texto(_expl(10, CT + timedelta(seconds=1)), _expl(11)))
    assert r.analisis is not None
    assert [p.pid for p in r.analisis.procesos] == [11]


def test_si_todo_se_descarta_es_error_y_nunca_lanza():
    assert _validar(_texto(_expl(777))).error
    assert _validar("no es json").error
    assert _validar('{"procesos": 3}').error
    assert _validar(_texto({"pid": "x"})).error


def test_dependientes_inventados_por_la_ia_se_ignoran():
    inventado = [{"pid": 5, "nombre": "inventado", "relacion": "hijo"}]
    r = _validar(_texto(_expl(10, dependientes=inventado)))
    assert r.analisis is not None
    deps = r.analisis.procesos[0].dependientes
    assert deps == [Dependiente(pid=1, nombre="padre-real", relacion="padre")]


def test_dependientes_no_verificables_quedan_en_none():
    deps = Deps(LecturaDependientes(None, "acceso_denegado"))
    r = _validar(_texto(_expl(10)), deps)
    assert r.analisis is not None
    assert r.analisis.procesos[0].dependientes is None


def test_orden_y_datos_salen_del_sensor_no_de_la_ia():
    r = _validar(_texto(_expl(12), _expl(10, pid_padre=3), _expl(10)))
    assert r.analisis is not None
    assert [p.pid for p in r.analisis.procesos] == [10, 12]
    assert r.analisis.procesos[0].memoria_bytes == 900
    assert r.analisis.schema_ == "liberacion@1"


def test_prompt_no_filtra_rutas():
    cand = [LecturaProceso(10, "/home/aron/secreto/app", 1.0, 1, CT)]
    assert "/home/aron" not in construir_prompt(cand, "cpu")


def test_analizar_liberacion_consulta_y_valida():
    class Agente:
        def consultar(self, prompt: str, cancelar=None) -> str:
            assert "10" in prompt
            return _texto(_expl(10))

    r = analizar_liberacion(Agente(), TOP, "ram", "falso", Deps())
    assert r.analisis is not None


def test_analizar_liberacion_error_del_agente_va_en_error():
    class Agente:
        def consultar(self, prompt: str, cancelar=None) -> str:
            raise RuntimeError("tiempo agotado")

    r = analizar_liberacion(Agente(), TOP, "ram", "falso", Deps())
    assert r.analisis is None and r.error == "tiempo agotado"
    assert analizar_liberacion(Agente(), [], "ram", "falso", Deps()).error
