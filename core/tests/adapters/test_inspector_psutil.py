from types import SimpleNamespace

import psutil

from companion.adapters.inspector_psutil import PsutilInspector
from companion.application.ports import ProcesoAbiertoInfo


class FakeProc:
    def __init__(
        self,
        pid: int,
        nombre: str = "proc",
        rutas: list[str] | None = None,
        error_open_files: Exception | None = None,
        error_name: Exception | None = None,
    ) -> None:
        self.pid = pid
        self._nombre = nombre
        self._rutas = rutas or []
        self._error_open_files = error_open_files
        self._error_name = error_name
        self.info = {"pid": pid, "name": None if error_name else nombre}

    def name(self) -> str:
        if self._error_name is not None:
            raise self._error_name
        return self._nombre

    def open_files(self) -> list[SimpleNamespace]:
        if self._error_open_files is not None:
            raise self._error_open_files
        return [SimpleNamespace(path=r) for r in self._rutas]


def test_prefijo_con_separador_y_no_colisiona_con_hermano(monkeypatch):
    procs = [
        FakeProc(20, "python", ["/c/pip/x", "/c/pip/y"]),
        FakeProc(10, "otro", ["/c/pipx/y"]),
    ]
    monkeypatch.setattr(psutil, "process_iter", lambda attrs=None: iter(procs))

    res = PsutilInspector().abiertos(["/c/pip"])

    assert res["/c/pip"].razon is None
    assert res["/c/pip"].procesos == [ProcesoAbiertoInfo(pid=20, nombre="python")]


def test_coincidencia_exacta_de_archivo(monkeypatch):
    procs = [
        FakeProc(5, "sqlite", ["/tmp/datos.db"]),
        FakeProc(6, "otro", ["/tmp/datos.db.bak"]),
    ]
    monkeypatch.setattr(psutil, "process_iter", lambda attrs=None: iter(procs))

    res = PsutilInspector().abiertos(["/tmp/datos.db"])

    assert res["/tmp/datos.db"].razon is None
    assert res["/tmp/datos.db"].procesos == [ProcesoAbiertoInfo(pid=5, nombre="sqlite")]


def test_access_denied_en_un_proceso_devuelve_acceso_denegado(monkeypatch):
    procs = [
        FakeProc(1, "ok", ["/c/pip/a"]),
        FakeProc(2, "root", error_open_files=psutil.AccessDenied(2)),
    ]
    monkeypatch.setattr(psutil, "process_iter", lambda attrs=None: iter(procs))

    res = PsutilInspector().abiertos(["/c/pip"])

    assert res["/c/pip"].procesos is None
    assert res["/c/pip"].razon == "acceso_denegado"


def test_no_such_process_se_ignora_y_otros_procesos_aparecen(monkeypatch):
    procs = [
        FakeProc(30, "primero", ["/c/pip/a"]),
        FakeProc(20, "muerto", error_open_files=psutil.NoSuchProcess(20)),
        FakeProc(10, "segundo", ["/c/pip/b"]),
    ]
    monkeypatch.setattr(psutil, "process_iter", lambda attrs=None: iter(procs))

    res = PsutilInspector().abiertos(["/c/pip"])

    assert res["/c/pip"].razon is None
    assert res["/c/pip"].procesos == [
        ProcesoAbiertoInfo(pid=10, nombre="segundo"),
        ProcesoAbiertoInfo(pid=30, nombre="primero"),
    ]


def test_lista_rutas_vacia_devuelve_dict_vacio(monkeypatch):
    llamado = False

    def fake_iter(attrs=None):
        nonlocal llamado
        llamado = True
        return iter([])

    monkeypatch.setattr(psutil, "process_iter", fake_iter)

    assert PsutilInspector().abiertos([]) == {}
    assert not llamado
