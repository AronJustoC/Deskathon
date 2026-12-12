"""Adaptador psutil de ProcessInspectorPort. Nunca lanza hacia afuera."""

from __future__ import annotations

import os

import psutil

from companion.application.ports import (
    LecturaConsecuencias,
    ProcesoAbiertoInfo,
)

_DENEGADO = "acceso_denegado"


def _normalizar_ruta(ruta: str) -> str:
    try:
        return os.path.normpath(os.path.realpath(ruta))
    except OSError:
        return os.path.normpath(ruta)


def _coincide_ruta(ruta_archivo: str, objetivo_norm: str, prefijo_norm: str) -> bool:
    return ruta_archivo == objetivo_norm or ruta_archivo.startswith(prefijo_norm)


class PsutilInspector:
    def abiertos(self, rutas: list[str]) -> dict[str, LecturaConsecuencias]:
        if not rutas:
            return {}

        objetivos: list[tuple[str, str, str]] = []
        vistos_por_ruta: dict[str, set[tuple[int, str]]] = {}
        for ruta in rutas:
            norm = _normalizar_ruta(ruta)
            prefijo = norm.rstrip("/\\") + os.sep
            objetivos.append((ruta, norm, prefijo))
            vistos_por_ruta.setdefault(ruta, set())

        acceso_denegado = False

        try:
            iterador = psutil.process_iter(["pid", "name"])
            for proc in iterador:
                try:
                    info = getattr(proc, "info", None)
                    pid = info.get("pid") if isinstance(info, dict) else None
                    nombre = info.get("name") if isinstance(info, dict) else None
                    if pid is None:
                        pid = proc.pid
                    if nombre is None:
                        nombre = proc.name()
                    archivos = proc.open_files()
                except (psutil.NoSuchProcess, psutil.ZombieProcess):
                    continue
                except psutil.AccessDenied:
                    acceso_denegado = True
                    continue
                except (psutil.Error, OSError):
                    continue

                nombre_str = str(nombre) if nombre is not None else ""
                for f in archivos or ():
                    ruta_raw = getattr(f, "path", None)
                    if not ruta_raw:
                        continue
                    ruta_norm = _normalizar_ruta(ruta_raw)
                    for ruta_orig, obj_norm, prefijo_norm in objetivos:
                        if _coincide_ruta(ruta_norm, obj_norm, prefijo_norm):
                            vistos_por_ruta[ruta_orig].add((int(pid), nombre_str))
        except psutil.AccessDenied:
            acceso_denegado = True
        except (psutil.Error, OSError):
            pass

        if acceso_denegado:
            return {
                ruta: LecturaConsecuencias(procesos=None, razon=_DENEGADO)
                for ruta in rutas
            }

        return {
            ruta: LecturaConsecuencias(
                procesos=[
                    ProcesoAbiertoInfo(pid=pid, nombre=nombre)
                    for pid, nombre in sorted(vistos_por_ruta[ruta], key=lambda x: x[0])
                ]
            )
            for ruta in rutas
        }
