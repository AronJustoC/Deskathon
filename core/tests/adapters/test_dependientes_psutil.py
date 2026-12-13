"""U2: dependientes (padre e hijos) con procesos reales; permisos denegados -> no verificable."""

from __future__ import annotations

import os
import subprocess
import sys
import time
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import psutil
import pytest

from companion.adapters.dependientes_psutil import PsutilDependientes

pytestmark = pytest.mark.skipif(os.name != "posix", reason="requiere posix")

# Un proceso que lanza un hijo y espera.
_CODIGO = (
    "import subprocess, sys, time; "
    "subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(60)']); "
    "time.sleep(60)"
)


def _ct(pid: int) -> datetime:
    return datetime.fromtimestamp(psutil.Process(pid).create_time(), tz=UTC)


@pytest.fixture
def padre_con_hijo() -> Iterator[int]:
    p = subprocess.Popen([sys.executable, "-c", _CODIGO])
    limite = time.monotonic() + 5
    while not psutil.Process(p.pid).children() and time.monotonic() < limite:
        time.sleep(0.05)
    yield p.pid
    for h in psutil.Process(p.pid).children(recursive=True):
        h.kill()
    p.kill()
    p.wait()


def test_devuelve_padre_e_hijos_correctos(padre_con_hijo: int):
    pid = padre_con_hijo
    r = PsutilDependientes().dependientes(pid, _ct(pid))
    assert r.razon is None and r.dependientes is not None
    hijos = {d.pid for d in r.dependientes if d.relacion == "hijo"}
    padres = {d.pid for d in r.dependientes if d.relacion == "padre"}
    assert hijos == {h.pid for h in psutil.Process(pid).children(recursive=True)}
    assert padres == {os.getpid()}


def test_proceso_cambiado_no_es_verificable(padre_con_hijo: int):
    pid = padre_con_hijo
    r = PsutilDependientes().dependientes(pid, _ct(pid) + timedelta(seconds=5))
    assert r.dependientes is None and r.razon == "proceso_cambiado"


def test_permiso_denegado_es_no_verificable(monkeypatch: pytest.MonkeyPatch):
    def denegado(pid: int):
        raise psutil.AccessDenied(pid)

    monkeypatch.setattr(psutil, "Process", denegado)
    r = PsutilDependientes().dependientes(123, datetime(2026, 1, 1, tzinfo=UTC))
    assert r.dependientes is None and r.razon == "acceso_denegado"


def test_proceso_inexistente_es_no_verificable(monkeypatch: pytest.MonkeyPatch):
    def no_existe(pid: int):
        raise psutil.NoSuchProcess(pid)

    monkeypatch.setattr(psutil, "Process", no_existe)
    r = PsutilDependientes().dependientes(123, datetime(2026, 1, 1, tzinfo=UTC))
    assert r.dependientes is None and r.razon == "proceso_no_existe"
