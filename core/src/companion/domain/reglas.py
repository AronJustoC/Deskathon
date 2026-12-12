"""Reglas puras para recomendar elementos y proteger rutas sensibles."""

import hashlib
from pathlib import PurePosixPath, PureWindowsPath
from typing import Literal

UMBRAL_BYTES = 524_288_000
UMBRAL_CACHE_BYTES = 104_857_600  # 100 MB
EXTENSIONES_INSTALADOR = frozenset(
    {".exe", ".msi", ".dmg", ".pkg", ".deb", ".rpm", ".appimage", ".iso"}
)
EXTENSIONES_BD = frozenset({".db", ".sqlite", ".sqlite3", ".mdb"})


def _normalizar(ruta: str) -> tuple[str, str, bool]:
    """Devuelve ancla y segmentos normalizados, con comparación Windows insensible."""
    if "\\" in ruta or (len(ruta) >= 2 and ruta[1] == ":"):
        path = PureWindowsPath(ruta)
        return (
            str(path.anchor).casefold(),
            "/".join(p.casefold() for p in path.parts[1:]),
            True,
        )
    path = PurePosixPath(ruta)
    return path.anchor, "/".join(path.parts[1:]), False


def _es_igual_o_subruta(ruta: str, raiz: str) -> bool:
    ruta_ancla, ruta_partes, ruta_windows = _normalizar(ruta)
    raiz_ancla, raiz_partes, raiz_windows = _normalizar(raiz)
    if ruta_windows != raiz_windows or ruta_ancla != raiz_ancla:
        return False
    if not raiz_partes:
        return not ruta_partes
    return ruta_partes == raiz_partes or ruta_partes.startswith(raiz_partes + "/")


def es_protegida(
    ruta_resuelta: str,
    home: str,
    raiz_cuarentena: str,
    es_repo_git: bool,
    es_bd: bool,
    raices_permitidas: tuple[str, ...] | list[str] = (),
) -> bool:
    """Indica si una ruta no debe ser candidata para limpieza o cuarentena."""
    if es_repo_git or es_bd:
        return True
    if _es_igual_o_subruta(ruta_resuelta, raiz_cuarentena):
        return True
    if _normalizar(ruta_resuelta) == _normalizar(home) or any(
        _es_igual_o_subruta(ruta_resuelta, f"{home.rstrip('/\\')}\\{nombre}")
        if "\\" in home or (len(home) >= 2 and home[1] == ":")
        else _es_igual_o_subruta(ruta_resuelta, f"{home.rstrip('/')}/{nombre}")
        for nombre in (".ssh", ".claude", ".codex")
    ):
        return True

    raices_sistema = (
        "/",
        "/etc",
        "/usr",
        "/bin",
        "/sbin",
        "/lib",
        "/lib64",
        "/var",
        "/boot",
        "/dev",
        "/proc",
        "/sys",
        "/System",
        "/Library",
        r"C:\Windows",
        r"C:\Program Files",
        r"C:\Program Files (x86)",
    )
    if any(_es_igual_o_subruta(ruta_resuelta, raiz) for raiz in raices_sistema):
        return True
    return bool(
        raices_permitidas
        and not any(
            _es_igual_o_subruta(ruta_resuelta, raiz) for raiz in raices_permitidas
        )
    )


def clasificar(
    origen: Literal["cache", "descargas"], nombre: str
) -> Literal["cache", "instalador", "archivo_grande"]:
    """Clasifica un elemento según su origen y extensión."""
    if origen == "cache":
        return "cache"
    sufijo = PurePosixPath(nombre.replace("\\", "/")).suffix.lower()
    return "instalador" if sufijo in EXTENSIONES_INSTALADOR else "archivo_grande"


def id_recomendacion(tipo: str, ruta_resuelta: str) -> str:
    """Genera un identificador estable para una recomendación."""
    digest = hashlib.sha256(
        f"{tipo}:{ruta_resuelta}".encode("utf-8")  # noqa: UP012
    ).hexdigest()[:12]
    return f"rec-{digest}"


def supera_umbral(tamano_bytes: int, origen: str = "descargas") -> bool:
    """Indica si el tamaño alcanza el umbral de recomendación según el origen."""
    umbral = UMBRAL_CACHE_BYTES if origen == "cache" else UMBRAL_BYTES
    return tamano_bytes >= umbral
