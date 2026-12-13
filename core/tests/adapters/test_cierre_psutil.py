"""U3: PsutilCierre con procesos reales; los huérfanos quedan fuera del árbol del núcleo."""

from __future__ import annotations

import os
import subprocess
import sys
import time
from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path

import psutil
import pytest

from companion.adapters.cierre_psutil import PsutilCierre
from companion.application.errores import ErrorAplicacion
from companion.contract.api_v1 import CodigoError

pytestmark = pytest.mark.skipif(
    os.name != "posix" or os.getuid() == 0, reason="requiere posix y usuario no root"
)


def _ct(pid: int) -> datetime:
    return datetime.fromtimestamp(psutil.Process(pid).create_time(), tz=UTC)


@pytest.fixture
def huerfano(tmp_path: Path) -> Iterator[Callable[[str], int]]:
    """Lanza un proceso que no cuelga del núcleo (doble fork con sh) y espera su listo."""
    pids: list[int] = []

    def lanzar(cuerpo: str) -> int:
        listo = tmp_path / f"listo{len(pids)}"
        codigo = f"import signal, time\n{cuerpo}\nopen({str(listo)!r}, 'w').close()\ntime.sleep(60)"
        sh = f'{sys.executable} -c "$1" >/dev/null 2>&1 & echo $!'
        r = subprocess.run(
            ["sh", "-c", sh, "sh", codigo], capture_output=True, text=True, check=True
        )
        pid = int(r.stdout.strip())
        pids.append(pid)
        limite = time.monotonic() + 5
        while not listo.exists() and time.monotonic() < limite:
            time.sleep(0.02)
        assert listo.exists()
        return pid

    yield lanzar
    for pid in pids:
        try:
            psutil.Process(pid).kill()
        except psutil.NoSuchProcess:
            pass


def _rechazo(pid: int, ct: datetime) -> ErrorAplicacion:
    with pytest.raises(ErrorAplicacion) as exc:
        PsutilCierre().cerrar(pid, ct, 0.5)
    return exc.value


def test_sigterm_se_aplica_y_el_proceso_termina(huerfano):
    pid = huerfano("")
    r = PsutilCierre().cerrar(pid, _ct(pid), 3.0)
    assert r.terminado is True
    assert not psutil.pid_exists(pid) or psutil.Process(pid).status() == "zombie"


def test_si_ignora_sigterm_no_hay_sigkill(huerfano):
    pid = huerfano("signal.signal(signal.SIGTERM, signal.SIG_IGN)")
    ct = _ct(pid)
    r = PsutilCierre().cerrar(pid, ct, 0.3)
    assert r.terminado is False
    assert psutil.Process(pid).is_running()


def test_proceso_cambiado_se_rechaza_y_no_se_toca(huerfano):
    pid = huerfano("")
    e = _rechazo(pid, _ct(pid) + timedelta(seconds=5))
    assert e.codigo is CodigoError.PROCESO_CAMBIADO
    assert psutil.Process(pid).is_running()


def test_pid_1_se_rechaza():
    assert _rechazo(1, _ct(1)).codigo is CodigoError.ACCESO_DENEGADO


def test_el_propio_nucleo_se_rechaza():
    pid = os.getpid()
    assert _rechazo(pid, _ct(pid)).codigo is CodigoError.ACCESO_DENEGADO


def test_hijo_del_nucleo_se_rechaza_y_sigue_vivo():
    hijo = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"])
    try:
        assert _rechazo(hijo.pid, _ct(hijo.pid)).codigo is CodigoError.ACCESO_DENEGADO
        assert hijo.poll() is None
    finally:
        hijo.kill()
        hijo.wait()


def test_ancestro_del_nucleo_se_rechaza():
    padre = psutil.Process().parent()
    if padre is None or padre.pid <= 1:
        pytest.skip("sin ancestro distinto de init")
    assert _rechazo(padre.pid, _ct(padre.pid)).codigo is CodigoError.ACCESO_DENEGADO


def test_proceso_de_otro_usuario_o_root_se_rechaza():
    uid = os.getuid()
    ajeno = next(
        (
            p
            for p in psutil.process_iter(["pid"])
            if p.pid > 1 and _uids(p) and any(u != uid for u in _uids(p))
        ),
        None,
    )
    if ajeno is None:
        pytest.skip("no hay procesos de otro usuario visibles")
    assert _rechazo(ajeno.pid, _ct(ajeno.pid)).codigo is CodigoError.ACCESO_DENEGADO


def test_si_el_nucleo_corre_como_root_no_cierra_nada(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(os, "getuid", lambda: 0)
    assert _rechazo(os.getpid() + 1, datetime.now(UTC)).codigo is (
        CodigoError.ACCESO_DENEGADO
    )


def test_proceso_inexistente(huerfano):
    pid = huerfano("")
    ct = _ct(pid)
    psutil.Process(pid).kill()
    time.sleep(0.2)
    assert _rechazo(pid, ct).codigo in (
        CodigoError.PROCESO_NO_ENCONTRADO,
        CodigoError.PROCESO_CAMBIADO,
    )


def _uids(p: psutil.Process) -> tuple[int, ...] | None:
    try:
        return tuple(p.uids())
    except psutil.Error:
        return None
