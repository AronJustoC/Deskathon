from companion.domain.ventana import Ventana


def test_hueco_grande_reinicia_la_racha() -> None:
    # Dos picos separados 600 s sin muestreo continuo no prueban una racha.
    v = Ventana(600, 80, hueco_max_s=5)
    v.agregar(0, 95)
    v.agregar(600, 95)
    assert v.sostenida() is False


def test_muestreo_continuo_sigue_sosteniendo() -> None:
    v = Ventana(600, 80, hueco_max_s=5)
    for t in range(0, 602, 2):
        v.agregar(t, 95)
    assert v.sostenida() is True
