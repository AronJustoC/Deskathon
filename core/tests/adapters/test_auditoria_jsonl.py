"""U4: auditoría en JSON Lines, una línea por acción, en el directorio de datos."""

from __future__ import annotations

import json
import os
import stat
from datetime import UTC, datetime
from pathlib import Path

from companion.adapters.auditoria_jsonl import (
    AuditoriaJsonl,
    ruta_auditoria_por_defecto,
)
from companion.application.cerrar_proceso import CerrarProceso
from companion.application.errores import ErrorAplicacion
from companion.application.ports import ResultadoCierre
from companion.contract.api_v1 import CodigoError
from companion.contract.liberacion_v1 import (
    AnalisisProceso,
    Dependiente,
    EntradaAuditoria,
)

AHORA = datetime(2026, 12, 12, 10, 0, tzinfo=UTC)


def _entrada(pid: int, resultado: str = "terminado") -> EntradaAuditoria:
    return EntradaAuditoria(
        fecha=AHORA,
        recurso="ram",
        pid=pid,
        nombre=f"p{pid}",
        accion="cerrar_proceso",
        prioridad_anterior=None,
        prioridad_nueva=None,
        dependientes=[Dependiente(pid=1, nombre="x", relacion="padre")],
        riesgo="alto",
        resultado=resultado,
    )


def test_una_linea_json_por_accion(tmp_path: Path):
    a = AuditoriaJsonl(tmp_path / "datos" / "auditoria.jsonl")
    for pid in (1, 2, 3):
        a.registrar(_entrada(pid))
    lineas = (tmp_path / "datos" / "auditoria.jsonl").read_text().splitlines()
    assert len(lineas) == 3
    assert [json.loads(x)["pid"] for x in lineas] == [1, 2, 3]
    assert set(json.loads(lineas[0])) == {
        "fecha", "recurso", "pid", "nombre", "accion", "prioridad_anterior",
        "prioridad_nueva", "dependientes", "riesgo", "resultado",
    }  # fmt: skip


def test_ultimas_devuelve_las_mas_recientes_primero_y_salta_lineas_rotas(
    tmp_path: Path,
):
    ruta = tmp_path / "a.jsonl"
    a = AuditoriaJsonl(ruta)
    assert a.ultimas(5) == []
    for pid in (1, 2, 3):
        a.registrar(_entrada(pid))
    with ruta.open("a") as f:
        f.write("basura\n")
    assert [e.pid for e in a.ultimas(2)] == [3, 2]
    assert [e.pid for e in a.ultimas(10)] == [3, 2, 1]


def test_archivo_privado(tmp_path: Path):
    ruta = tmp_path / "a.jsonl"
    AuditoriaJsonl(ruta).registrar(_entrada(1))
    assert stat.S_IMODE(os.stat(ruta).st_mode) == 0o600


def test_ruta_por_defecto_respeta_xdg_data_home(tmp_path: Path):
    esperado = tmp_path / "xdg_data" / "companion" / "auditoria.jsonl"
    assert ruta_auditoria_por_defecto(sistema="Linux") == esperado


def _proceso() -> AnalisisProceso:
    return AnalisisProceso(
        pid=42,
        nombre="chrome",
        create_time=AHORA,
        cpu_porcentaje=None,
        memoria_bytes=10,
        que_es="a",
        si_se_baja="b",
        si_se_cierra="c",
        riesgo="medio",
        dependientes=None,
    )


class Cierre:
    def __init__(self, error: ErrorAplicacion | None = None) -> None:
        self.error = error

    def cerrar(self, pid, create_time, espera_s):
        if self.error:
            raise self.error
        return ResultadoCierre(terminado=True)


def test_cerrar_deja_una_linea_en_exito_y_otra_en_rechazo(tmp_path: Path):
    a = AuditoriaJsonl(tmp_path / "a.jsonl")
    CerrarProceso(Cierre(), a, lambda: AHORA).ejecutar("ram", _proceso())
    error = ErrorAplicacion(CodigoError.ACCESO_DENEGADO, "no")
    try:
        CerrarProceso(Cierre(error), a, lambda: AHORA).ejecutar("ram", _proceso())
    except ErrorAplicacion:
        pass
    e = a.ultimas(10)
    assert [x.resultado for x in reversed(e)] == [
        "terminado",
        "rechazado:acceso_denegado",
    ]
    assert e[0].accion == "cerrar_proceso" and e[0].pid == 42 and e[0].fecha == AHORA
