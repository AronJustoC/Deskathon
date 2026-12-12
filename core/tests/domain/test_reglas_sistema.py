from companion.contract.report_v1 import Accion, Metrica, Riesgo, TipoSistema
from companion.domain.reglas_sistema import (
    UMBRAL_CPU_NUCLEO_PORCENTAJE,
    UMBRAL_USS_BYTES,
    cpu_sostenida,
    memoria_proceso,
    presion_cpu,
    presion_memoria,
    proceso_zombi,
    riesgo_oom,
    swap_alto,
)


def test_uss_bytes_umbral():
    assert UMBRAL_USS_BYTES == 1_073_741_824


def test_memoria_proceso_exacto_dispara():
    r = memoria_proceso(7, "chrome", None, UMBRAL_USS_BYTES)
    assert r is not None
    assert r.tipo == TipoSistema.MEMORIA_PROCESO
    assert r.accion == Accion.SOLO_INFORMAR
    assert r.proceso is not None and r.proceso.pid == 7


def test_memoria_proceso_uno_menos_no_dispara():
    assert memoria_proceso(7, "chrome", None, UMBRAL_USS_BYTES - 1) is None


def test_regla_cpu_sostenida_umbral_exacto():
    # Estricto (> 80), igual que el texto del artifact: 80 no dispara.
    assert cpu_sostenida(7, "ffmpeg", None, UMBRAL_CPU_NUCLEO_PORCENTAJE) is None
    r = cpu_sostenida(7, "ffmpeg", None, 80.1)
    assert r is not None
    assert r.tipo == TipoSistema.CPU_SOSTENIDA
    assert r.accion == Accion.RENICE
    assert r.reversible is False
    assert r.riesgo == Riesgo.BAJO
    assert r.metrica == Metrica.CPU_PORCENTAJE_NUCLEO
    assert (r.umbral, r.ventana_s) == (80.0, None)


def test_swap_alto_dispara_sin_zram():
    r = swap_alto(51, zram_activo=False)
    assert r is not None
    assert r.proceso is None
    assert r.accion == Accion.ACTIVAR_ZRAM
    assert r.riesgo == Riesgo.MEDIO


def test_swap_alto_con_zram_no_dispara():
    assert swap_alto(80, zram_activo=True) is None
    assert swap_alto(50, zram_activo=False) is None


def test_riesgo_oom_dispara_con_ram_y_swap():
    r = riesgo_oom(95, 95)
    assert r is not None
    assert r.proceso is None
    assert r.riesgo == Riesgo.ALTO
    assert r.accion == Accion.SOLO_INFORMAR


def test_riesgo_oom_solo_ram_no_dispara():
    assert riesgo_oom(95, 40) is None
    assert riesgo_oom(40, 95) is None


def test_presion_memoria_dispara():
    r = presion_memoria(10.1)
    assert r is not None
    assert r.accion == Accion.SOLO_INFORMAR
    assert presion_memoria(10) is None


def test_presion_memoria_none_no_dispara():
    assert presion_memoria(None) is None


def test_presion_cpu_en_el_umbral():
    assert presion_cpu(20) is None
    r = presion_cpu(20.1)
    assert r is not None
    assert r.tipo == TipoSistema.PRESION_CPU


def test_presion_cpu_none_no_dispara():
    assert presion_cpu(None) is None


def test_zombi_reporta_el_padre():
    r = proceso_zombi(99, "defunct", None, pid_padre=42)
    assert r.pid_padre == 42
    assert r.accion == Accion.REINICIAR_PADRE
    assert r.reversible is False
    assert r.riesgo == Riesgo.MEDIO
    assert r.accion != Accion.CERRAR_PROCESO
