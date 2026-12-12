"""Reglas puras de RAM, swap y presión. Reciben valores ya medidos; sin I/O."""

from datetime import datetime

from companion.contract.report_v1 import (
    Accion,
    Metrica,
    ProcesoSistema,
    RecomendacionSistema,
    Riesgo,
    TipoSistema,
)
from companion.domain.reglas import id_recomendacion

UMBRAL_USS_BYTES = 1_073_741_824  # 1 GiB, fijo por ahora
UMBRAL_SWAP_PORCENTAJE = 50.0
UMBRAL_OOM_PORCENTAJE = 90.0
UMBRAL_PSI_MEMORIA_AVG10 = 10.0
UMBRAL_PSI_CPU_AVG60 = 20.0
UMBRAL_CPU_NUCLEO_PORCENTAJE = 80.0  # estricto: 80 no dispara
VENTANA_CPU_SOSTENIDA_S = 600
# Un hueco mayor entre muestras rompe la racha: sin muestreo continuo no hay prueba.
HUECO_MAX_MUESTRA_CPU_S = 5.0

_GLOBAL = "global"


def memoria_proceso(
    pid: int, nombre: str, create_time: datetime | None, uss_bytes: int
) -> RecomendacionSistema | None:
    if uss_bytes < UMBRAL_USS_BYTES:
        return None
    tipo = TipoSistema.MEMORIA_PROCESO
    return RecomendacionSistema(
        id=id_recomendacion(tipo, f"pid:{pid}"),
        tipo=tipo,
        proceso=ProcesoSistema(pid=pid, nombre=nombre, create_time=create_time),
        pid_padre=None,
        metrica=Metrica.USS_BYTES,
        valor=float(uss_bytes),
        umbral=float(UMBRAL_USS_BYTES),
        ventana_s=None,
        accion=Accion.SOLO_INFORMAR,
        reversible=True,
        riesgo=Riesgo.BAJO,
        beneficio_texto=f"{nombre} usa mucha memoria propia.",
        riesgo_texto="Solo informa; no se toca el proceso.",
    )


def cpu_sostenida(
    pid: int, nombre: str, create_time: datetime | None, cpu_porcentaje_nucleo: float
) -> RecomendacionSistema | None:
    """Valor ya medido; la duración sostenida la verifica la ventana (application)."""
    if cpu_porcentaje_nucleo <= UMBRAL_CPU_NUCLEO_PORCENTAJE:
        return None
    tipo = TipoSistema.CPU_SOSTENIDA
    return RecomendacionSistema(
        id=id_recomendacion(tipo, f"pid:{pid}"),
        tipo=tipo,
        proceso=ProcesoSistema(pid=pid, nombre=nombre, create_time=create_time),
        pid_padre=None,
        metrica=Metrica.CPU_PORCENTAJE_NUCLEO,
        valor=cpu_porcentaje_nucleo,
        umbral=UMBRAL_CPU_NUCLEO_PORCENTAJE,
        ventana_s=VENTANA_CPU_SOSTENIDA_S,
        accion=Accion.RENICE,
        # Subir el nice no se revierte sin privilegios: bajarlo requiere root.
        reversible=False,
        riesgo=Riesgo.BAJO,
        beneficio_texto=f"{nombre} usa mucha CPU sin parar; bajarle la prioridad libera el equipo.",
        riesgo_texto="Solo cambia su prioridad; el proceso sigue corriendo. Devolverla requiere permisos de administrador.",
    )


def swap_alto(swap_porcentaje: float, zram_activo: bool) -> RecomendacionSistema | None:
    if swap_porcentaje <= UMBRAL_SWAP_PORCENTAJE or zram_activo:
        return None
    tipo = TipoSistema.SWAP_ALTO
    return RecomendacionSistema(
        id=id_recomendacion(tipo, _GLOBAL),
        tipo=tipo,
        proceso=None,
        pid_padre=None,
        metrica=Metrica.SWAP_PORCENTAJE,
        valor=swap_porcentaje,
        umbral=UMBRAL_SWAP_PORCENTAJE,
        ventana_s=None,
        accion=Accion.ACTIVAR_ZRAM,
        reversible=True,
        riesgo=Riesgo.MEDIO,
        beneficio_texto="Activar zram alivia el uso de swap en disco.",
        riesgo_texto="Solo informa; activarlo es un cambio del sistema.",
    )


def riesgo_oom(
    ram_porcentaje: float, swap_porcentaje: float
) -> RecomendacionSistema | None:
    if not (
        ram_porcentaje > UMBRAL_OOM_PORCENTAJE
        and swap_porcentaje > UMBRAL_OOM_PORCENTAJE
    ):
        return None
    tipo = TipoSistema.RIESGO_OOM
    return RecomendacionSistema(
        id=id_recomendacion(tipo, _GLOBAL),
        tipo=tipo,
        proceso=None,
        pid_padre=None,
        metrica=Metrica.RAM_PORCENTAJE,
        valor=ram_porcentaje,
        umbral=UMBRAL_OOM_PORCENTAJE,
        ventana_s=None,
        accion=Accion.SOLO_INFORMAR,
        reversible=True,
        riesgo=Riesgo.ALTO,
        beneficio_texto="RAM y swap casi llenas: cerrar programas evita un cierre forzado.",
        riesgo_texto="Solo informa; el sistema podría matar procesos por falta de memoria.",
    )


def presion_memoria(psi_some_avg10: float | None) -> RecomendacionSistema | None:
    if psi_some_avg10 is None or psi_some_avg10 <= UMBRAL_PSI_MEMORIA_AVG10:
        return None
    tipo = TipoSistema.PRESION_MEMORIA
    return RecomendacionSistema(
        id=id_recomendacion(tipo, _GLOBAL),
        tipo=tipo,
        proceso=None,
        pid_padre=None,
        metrica=Metrica.PSI_SOME_AVG10,
        valor=psi_some_avg10,
        umbral=UMBRAL_PSI_MEMORIA_AVG10,
        ventana_s=10,
        accion=Accion.SOLO_INFORMAR,
        reversible=True,
        riesgo=Riesgo.BAJO,
        beneficio_texto="El sistema espera por memoria; liberar RAM lo acelera.",
        riesgo_texto="Solo informa; no se cambia nada.",
    )


def presion_cpu(psi_cpu_some_avg60: float | None) -> RecomendacionSistema | None:
    if psi_cpu_some_avg60 is None or psi_cpu_some_avg60 <= UMBRAL_PSI_CPU_AVG60:
        return None
    tipo = TipoSistema.PRESION_CPU
    return RecomendacionSistema(
        id=id_recomendacion(tipo, _GLOBAL),
        tipo=tipo,
        proceso=None,
        pid_padre=None,
        metrica=Metrica.PSI_SOME_AVG60,
        valor=psi_cpu_some_avg60,
        umbral=UMBRAL_PSI_CPU_AVG60,
        ventana_s=60,
        accion=Accion.SOLO_INFORMAR,
        reversible=True,
        riesgo=Riesgo.BAJO,
        beneficio_texto="Los procesos esperan CPU; cerrar carga pesada lo alivia.",
        riesgo_texto="Solo informa; no se cambia nada.",
    )


def proceso_zombi(
    pid: int, nombre: str, create_time: datetime | None, pid_padre: int
) -> RecomendacionSistema:
    """Reporta sobre el padre; el zombi nunca se mata."""
    tipo = TipoSistema.PROCESO_ZOMBI
    return RecomendacionSistema(
        id=id_recomendacion(tipo, f"pid:{pid}"),
        tipo=tipo,
        proceso=ProcesoSistema(pid=pid, nombre=nombre, create_time=create_time),
        pid_padre=pid_padre,
        metrica=Metrica.PROCESOS_ZOMBI,
        valor=1.0,
        umbral=1.0,
        ventana_s=None,
        accion=Accion.REINICIAR_PADRE,
        reversible=False,
        riesgo=Riesgo.MEDIO,
        beneficio_texto="Reiniciar el proceso padre libera el zombi.",
        riesgo_texto="Reiniciar el padre cierra su trabajo en curso.",
    )
