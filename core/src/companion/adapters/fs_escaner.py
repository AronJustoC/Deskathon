"""Adaptadores de escaneo de directorios y resolución de rutas."""

from __future__ import annotations

import os
import platform
import time
from collections.abc import Callable, Sequence
from pathlib import Path

from companion.application.ports import Candidato, LecturaCandidatos
from companion.domain.reglas import EXTENSIONES_BD

Raiz = tuple[Path, str | None]

# Solo carpetas de caché dentro de cada perfil; nunca el perfil completo.
_PERFILES_LINUX = (
    ("google-chrome/*/Cache", "Chrome (caché)"),
    ("google-chrome/*/Code Cache", "Chrome (caché)"),
    ("chromium/*/Cache", "Chromium (caché)"),
    ("BraveSoftware/Brave-Browser/*/Cache", "Brave (caché)"),
    ("mozilla/firefox/*/cache2", "Firefox (caché)"),
)

_PERFILES_DARWIN = (
    ("Google/Chrome/*/Cache", "Chrome (caché)"),
    ("Firefox/Profiles/*/cache2", "Firefox (caché)"),
)
_PERFILES_WINDOWS = (
    ("Google/Chrome/User Data/*/Cache", "Chrome (caché)"),
    ("Mozilla/Firefox/Profiles/*/cache2", "Firefox (caché)"),
)


def _expandir_perfiles(base: Path, patron: str, etiqueta: str) -> list[Raiz]:
    """Expande el glob de perfiles; descarta symlinks y lo que no sea carpeta."""
    try:
        return [
            (ruta, etiqueta)
            for ruta in sorted(base.glob(patron))
            if ruta.is_dir() and not ruta.is_symlink() and not ruta.parent.is_symlink()
        ]
    except OSError:
        return []


def raices_por_defecto(
    home: Path | None = None, sistema: str | None = None
) -> tuple[tuple[Raiz, ...], Path]:
    """Devuelve raíces (ruta, etiqueta) de caché y la carpeta de descargas."""
    home = home or Path.home()
    sistema = sistema or platform.system()

    caches: tuple[Raiz, ...]
    if sistema == "Linux":
        xdg_cache = Path(os.environ.get("XDG_CACHE_HOME", home / ".cache"))
        caches = (
            (xdg_cache / "pip", "pip"),
            (home / ".npm", "npm"),
            (xdg_cache / "npm", "npm"),
            (xdg_cache / "thumbnails", "Miniaturas"),
            (xdg_cache / "yarn", "Yarn"),
            (xdg_cache / "pnpm", "pnpm"),
            (xdg_cache / "go-build", "Go (compilación)"),
            (home / ".gradle/caches", "Gradle"),
        )
        for patron, etiqueta in _PERFILES_LINUX:
            caches += tuple(_expandir_perfiles(xdg_cache, patron, etiqueta))
    elif sistema == "Darwin":
        caches = (
            (home / "Library/Caches/pip", None),
            (home / ".npm", None),
            (home / "Library/Caches/npm", None),
            (home / "Library/Caches/com.apple.QuickLook.thumbnailcache", None),
        )
        for patron, etiqueta in _PERFILES_DARWIN:
            caches += tuple(
                _expandir_perfiles(home / "Library/Caches", patron, etiqueta)
            )
    elif sistema == "Windows":
        local = Path(os.environ.get("LOCALAPPDATA", home / "AppData/Local"))
        caches = (
            (local / "pip/Cache", None),
            (local / "npm-cache", None),
            (home / "AppData/Roaming/npm-cache", None),
            (local / "Microsoft/Windows/Explorer", None),
        )
        for patron, etiqueta in _PERFILES_WINDOWS:
            caches += tuple(_expandir_perfiles(local, patron, etiqueta))
    else:
        caches = ()

    downloads = home / "Downloads"
    if not downloads.exists() and (home / "Descargas").exists():
        downloads = home / "Descargas"
    return caches, downloads


def _tamano_directorio(
    raiz: str,
    deadline: float | None = None,
    timeout_check: Callable[[], bool] | None = None,
) -> tuple[int, bool]:
    """Suma archivos regulares sin seguir enlaces simbólicos."""
    total = 0
    pendientes = [raiz]
    while pendientes:
        if timeout_check is not None and timeout_check():
            return total, True
        directorio = pendientes.pop()
        try:
            with os.scandir(directorio) as entradas:
                for entrada in entradas:
                    if timeout_check is not None and timeout_check():
                        return total, True
                    try:
                        if entrada.is_symlink():
                            continue
                        if entrada.is_dir(follow_symlinks=False):
                            pendientes.append(entrada.path)
                        elif entrada.is_file(follow_symlinks=False):
                            total += entrada.stat(follow_symlinks=False).st_size
                    except OSError:
                        continue
        except OSError:
            continue
    return total, False


class FsDirectoryScanner:
    """Escanea ubicaciones de caché y archivos en el primer nivel de Descargas."""

    def __init__(
        self,
        raices_cache: Sequence[Path | str | tuple[Path | str, str | None]]
        | None = None,
        raiz_descargas: Path | str | None = None,
    ) -> None:
        cache_default, downloads_default = raices_por_defecto()
        self.raices_cache: tuple[Raiz, ...] = tuple(
            (Path(r[0]), r[1]) if isinstance(r, tuple) else (Path(r), None)
            for r in (cache_default if raices_cache is None else raices_cache)
        )
        self.raiz_descargas = Path(
            downloads_default if raiz_descargas is None else raiz_descargas
        )

    def candidatos(self, timeout_s: float = 5.0) -> LecturaCandidatos:
        deadline = time.monotonic() + timeout_s
        raices = (*(r for r, _ in self.raices_cache), self.raiz_descargas)
        resueltas = tuple(dict.fromkeys(os.path.realpath(str(r)) for r in raices))
        candidatos: list[Candidato] = []
        razon: str | None = None
        incompleto = False

        def agotado() -> bool:
            return time.monotonic() >= deadline

        for raiz, etiqueta in self.raices_cache:
            if agotado():
                incompleto = True
                break
            try:
                if raiz.is_symlink():
                    razon = razon or "raiz_no_valida"
                    continue
                ruta_real = os.path.realpath(str(raiz))
                if not os.path.isdir(ruta_real):
                    razon = razon or "raiz_no_encontrada"
                    continue
                tamano, vencido = _tamano_directorio(ruta_real, deadline, agotado)
                candidatos.append(
                    Candidato(ruta_real, tamano, True, "cache", etiqueta or raiz.name)
                )
                if vencido or agotado():
                    incompleto = True
                    break
            except PermissionError:
                razon = razon or "acceso_denegado"
            except OSError:
                razon = razon or "error_lectura"

        if not incompleto and not agotado():
            raiz = self.raiz_descargas
            try:
                if raiz.is_symlink():
                    razon = razon or "raiz_no_valida"
                else:
                    ruta_real = os.path.realpath(str(raiz))
                    if not os.path.isdir(ruta_real):
                        razon = razon or "raiz_no_encontrada"
                    else:
                        with os.scandir(ruta_real) as entradas:
                            for entrada in entradas:
                                if agotado():
                                    incompleto = True
                                    break
                                try:
                                    if entrada.is_file(follow_symlinks=False):
                                        candidatos.append(
                                            Candidato(
                                                os.path.realpath(entrada.path),
                                                entrada.stat(
                                                    follow_symlinks=False
                                                ).st_size,
                                                False,
                                                "descargas",
                                                entrada.name,
                                            )
                                        )
                                except OSError:
                                    continue
            except PermissionError:
                razon = razon or "acceso_denegado"
            except OSError:
                razon = razon or "error_lectura"
        elif agotado():
            incompleto = True

        if incompleto:
            razon = "escaneo_incompleto"
        return LecturaCandidatos(candidatos, resueltas, incompleto, razon)

    def medir(self, ruta: str) -> int | None:
        try:
            metadata = os.lstat(ruta)
            if os.path.islink(ruta):
                return metadata.st_size
            if os.path.isfile(ruta):
                return metadata.st_size
            if os.path.isdir(ruta):
                return _tamano_directorio(os.path.realpath(ruta))[0]
            return None
        except OSError:
            return None


class FsPathResolver:
    """Resuelve rutas y detecta repositorios y ubicaciones de bases de datos."""

    def resolver(self, ruta: str) -> str:
        return os.path.realpath(ruta)

    def es_repo_git(self, ruta_resuelta: str) -> bool:
        actual = Path(ruta_resuelta)
        if not actual.is_dir():
            actual = actual.parent
        for directorio in (actual, *actual.parents):
            try:
                if (directorio / ".git").exists():
                    return True
            except OSError:
                continue
        return False

    def es_bd(self, ruta_resuelta: str) -> bool:
        actual = Path(ruta_resuelta)
        if actual.suffix.lower() in EXTENSIONES_BD:
            return True
        nombres_datos = {"mysql", "mysqld", "postgres", "postgresql", "pgdata"}
        if not actual.is_dir():
            actual = actual.parent
        for directorio in (actual, *actual.parents):
            if directorio.name.lower() in nombres_datos:
                return True
            try:
                if (directorio / "PG_VERSION").is_file() or (
                    directorio / "ibdata1"
                ).is_file():
                    return True
            except OSError:
                continue
        return False
