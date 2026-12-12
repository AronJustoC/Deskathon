"""PsutilPrioridad con un proceso hijo real del mismo usuario."""

from __future__ import annotations

import os
import subprocess
import sys
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import psutil
import pytest

from companion.adapters.prioridad_psutil import PsutilPrioridad
from companion.application.errores import ErrorAplicacion
from companion.contract.api_v1 import CodigoError

pytestmark = pytest.mark.skipif(
    os.name != "posix" or os.getuid() == 0, reason="requiere posix y usuario no root"
)


@pytest.fixture
def hijo() -> Iterator[tuple[int, datetime]]:
    p = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"])
    ct = datetime.fromtimestamp(psutil.Process(p.pid).create_time(), tz=UTC)
    yield p.pid, ct
    p.kill()
    p.wait()


def test_sube_a_10_y_devuelve_nice_anterior(hijo):
    pid, ct = hijo
    antes = psutil.Process(pid).nice()
    r = PsutilPrioridad().renice(pid, ct, 10)
    assert (r.nice_anterior, r.nice_nuevo) == (antes, 10)
    assert psutil.Process(pid).nice() == 10


def test_si_ya_esta_en_10_o_mas_no_lo_baja(hijo):
    pid, ct = hijo
    psutil.Process(pid).nice(15)
    r = PsutilPrioridad().renice(pid, ct, 10)
    assert (r.nice_anterior, r.nice_nuevo) == (15, 15)
    assert psutil.Process(pid).nice() == 15


def test_create_time_distinto_es_conflicto_y_no_toca(hijo):
    pid, ct = hijo
    antes = psutil.Process(pid).nice()
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilPrioridad().renice(pid, ct + timedelta(seconds=5), 10)
    assert exc.value.codigo is CodigoError.PROCESO_CAMBIADO
    assert psutil.Process(pid).nice() == antes


def test_sin_create_time_es_conflicto(hijo):
    pid, _ = hijo
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilPrioridad().renice(pid, None, 10)
    assert exc.value.codigo is CodigoError.PROCESO_CAMBIADO


@pytest.mark.parametrize("pid", [1, 0])
def test_nunca_pid_1_ni_0(pid: int):
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilPrioridad().renice(pid, datetime.now(UTC), 10)
    assert exc.value.codigo is CodigoError.ACCESO_DENEGADO


def test_nunca_el_propio_companion():
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilPrioridad().renice(os.getpid(), datetime.now(UTC), 10)
    assert exc.value.codigo is CodigoError.ACCESO_DENEGADO


def test_proceso_de_otro_usuario_se_rechaza(hijo, monkeypatch: pytest.MonkeyPatch):
    pid, ct = hijo
    antes = psutil.Process(pid).nice()
    real = os.getuid()
    monkeypatch.setattr(os, "getuid", lambda: real + 1)
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilPrioridad().renice(pid, ct, 10)
    assert exc.value.codigo is CodigoError.ACCESO_DENEGADO
    monkeypatch.undo()
    assert psutil.Process(pid).nice() == antes


def test_proceso_inexistente(hijo):
    pid, ct = hijo
    p = psutil.Process(pid)
    p.kill()
    p.wait()
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilPrioridad().renice(pid, ct, 10)
    assert exc.value.codigo in {
        CodigoError.PROCESO_NO_ENCONTRADO,
        CodigoError.PROCESO_CAMBIADO,
    }


def test_access_denied_de_psutil_se_traduce(hijo, monkeypatch: pytest.MonkeyPatch):
    pid, ct = hijo

    def _nice(self, value=None):
        raise psutil.AccessDenied(pid)

    monkeypatch.setattr(psutil.Process, "nice", _nice)
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilPrioridad().renice(pid, ct, 10)
    assert exc.value.codigo is CodigoError.ACCESO_DENEGADO


@pytest.mark.parametrize("nuevo", [-5, 0])
def test_nunca_pide_mas_prioridad(hijo, nuevo: int):
    pid, ct = hijo
    with pytest.raises(ValueError):
        PsutilPrioridad().renice(pid, ct, nuevo)
