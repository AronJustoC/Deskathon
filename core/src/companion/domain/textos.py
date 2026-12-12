from typing import Literal

TipoItem = Literal["cache", "instalador", "archivo_grande"]
NivelRiesgo = Literal["bajo", "medio", "alto"]

_RIESGO_BASE: dict[TipoItem, NivelRiesgo] = {
    "cache": "bajo",
    "instalador": "bajo",
    "archivo_grande": "medio",
}

_NAVEGADORES = ("Chrome", "Chromium", "Brave", "Firefox")

_GIB = 1024**3
_MIB = 1024**2


def riesgo(tipo: TipoItem, n_procesos_abiertos: int | None) -> NivelRiesgo:
    """Calcula el nivel de riesgo según el tipo de elemento y procesos abiertos."""
    if n_procesos_abiertos is None:
        base = _RIESGO_BASE[tipo]
        return "medio" if base == "bajo" else base
    if n_procesos_abiertos > 0:
        return "alto"
    return _RIESGO_BASE[tipo]


def formatear_tamano(tamano_bytes: int) -> str:
    """Formatea un tamaño en bytes usando base binaria (GB o MB)."""
    if tamano_bytes >= _GIB:
        gb = tamano_bytes / _GIB
        if gb.is_integer():
            return f"{int(gb)} GB"
        return f"{gb:.1f} GB"
    mb = round(tamano_bytes / _MIB)
    return f"{mb} MB"


def textos(tipo: TipoItem, tamano_bytes: int, nombre: str) -> tuple[str, str]:
    """Devuelve (beneficio_texto, riesgo_texto) en español para el elemento."""
    tam = formatear_tamano(tamano_bytes)
    if tipo == "cache":
        riesgo_cache = "Las próximas ejecuciones o instalaciones serán más lentas."
        if "(caché)" in nombre and nombre.startswith(_NAVEGADORES):
            riesgo_cache = (
                "las páginas cargarán más lento la primera vez; "
                "sesiones y contraseñas no se tocan"
            )
        return (
            f"Libera {tam}; {nombre} vuelve a descargar lo que necesite.",
            riesgo_cache,
        )
    if tipo == "instalador":
        return (
            f"Libera {tam} moviendo el instalador {nombre} a cuarentena.",
            "Si necesitas reinstalarlo sin conexión, tendrás que restaurarlo antes.",
        )
    return (
        f"Libera {tam} moviendo {nombre} a cuarentena.",
        "Asegúrate de no necesitar este archivo antes de vaciar la cuarentena.",
    )
