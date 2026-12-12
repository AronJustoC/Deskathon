"""AlmacenJobs: límite de pendientes, expulsión solo de terminados y cancelación."""

from companion.application.analisis_jobs import AlmacenJobs


def _crear(almacen: AlmacenJobs) -> str:
    id_ = almacen.crear()
    assert id_ is not None
    return id_


def _estado(almacen: AlmacenJobs, id_: str) -> str | None:
    job = almacen.obtener(id_)
    return None if job is None else job.estado


def test_tercer_pendiente_se_rechaza_y_terminar_libera() -> None:
    almacen = AlmacenJobs()
    a, _ = _crear(almacen), _crear(almacen)
    assert almacen.crear() is None
    almacen.terminar(a, "listo")
    assert almacen.crear() is not None


def test_expulsion_fifo_solo_de_terminados_nunca_de_pendientes() -> None:
    almacen = AlmacenJobs(maximo=1, max_pendientes=10)
    a, b, c = (_crear(almacen) for _ in range(3))
    almacen.terminar(a, "listo")
    almacen.terminar(b, "error", detalle="x")
    d = _crear(almacen)  # dispara la limpieza: 2 terminados > máximo 1
    assert _estado(almacen, a) is None  # el terminado más viejo
    assert _estado(almacen, b) == "error"
    assert _estado(almacen, c) == "pendiente"
    assert _estado(almacen, d) == "pendiente"


def test_con_maximo_cero_los_pendientes_sobreviven() -> None:
    almacen = AlmacenJobs(maximo=0, max_pendientes=10)
    a, b = _crear(almacen), _crear(almacen)
    almacen.cancelar(a)
    _crear(almacen)
    assert _estado(almacen, a) is None  # cancelado = terminado, expulsable
    assert _estado(almacen, b) == "pendiente"


def test_cancelar_activa_el_evento_y_no_se_sobrescribe() -> None:
    almacen = AlmacenJobs()
    a = _crear(almacen)
    evento = almacen.evento_cancelacion(a)
    job = almacen.cancelar(a)
    assert job is not None and job.estado == "cancelado" and evento.is_set()
    almacen.terminar(a, "listo")
    almacen.terminar(a, "error", detalle="x")
    final = almacen.obtener(a)
    assert final is not None and final.estado == "cancelado" and final.detalle is None


def test_cancelar_terminado_o_inexistente() -> None:
    almacen = AlmacenJobs()
    a = _crear(almacen)
    almacen.terminar(a, "listo")
    job = almacen.cancelar(a)
    assert job is not None and job.estado == "listo"
    assert not almacen.evento_cancelacion(a).is_set()
    assert almacen.cancelar("no-existe") is None
