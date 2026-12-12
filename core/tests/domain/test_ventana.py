from companion.domain.ventana import Ventana

N = 600
UMBRAL = 80.0


def _llena(valor: float, hasta: int = N, paso: int = 10) -> Ventana:
    v = Ventana(N, UMBRAL)
    for t in range(0, hasta + 1, paso):
        v.agregar(float(t), valor)
    return v


def test_ventana_completa_dispara():
    v = _llena(95.0)
    assert v.cubierta()
    assert v.sostenida()


def test_una_muestra_baja_resetea():
    v = Ventana(N, UMBRAL)
    for t in range(0, N + 1, 10):
        v.agregar(float(t), 50.0 if t == 300 else 95.0)
    assert v.cubierta()
    assert not v.sostenida()


def test_cobertura_insuficiente():
    v = _llena(95.0, hasta=N - 10)
    assert not v.cubierta()
    assert not v.sostenida()


def test_umbral_exacto_no_cuenta():
    assert not _llena(UMBRAL).sostenida()


def test_la_muestra_baja_sale_de_la_ventana():
    v = Ventana(N, UMBRAL)
    v.agregar(0.0, 10.0)
    for t in range(10, 2 * N + 1, 10):
        v.agregar(float(t), 95.0)
    assert v.sostenida()
