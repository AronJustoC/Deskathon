"""Dependientes de un proceso (padre e hijos) con psutil. Nunca lanza hacia afuera."""

from __future__ import annotations

from datetime import UTC, datetime

import psutil

from companion.application.ports import LecturaDependientes
from companion.contract.liberacion_v1 import Dependiente

MAX_HIJOS = 50  # ponytail: tope para no inflar la respuesta; subir si hace falta


class PsutilDependientes:
    def dependientes(self, pid: int, create_time: datetime) -> LecturaDependientes:
        try:
            proc = psutil.Process(pid)
            if datetime.fromtimestamp(proc.create_time(), tz=UTC) != create_time:
                return LecturaDependientes(None, "proceso_cambiado")
            lista: list[Dependiente] = []
            padre = proc.parent()
            if padre is not None:
                lista.append(
                    Dependiente(pid=padre.pid, nombre=padre.name(), relacion="padre")
                )
            for hijo in proc.children(recursive=True)[:MAX_HIJOS]:
                try:
                    lista.append(
                        Dependiente(pid=hijo.pid, nombre=hijo.name(), relacion="hijo")
                    )
                except psutil.NoSuchProcess:
                    continue  # el hijo terminó mientras se leía
            return LecturaDependientes(lista)
        except psutil.AccessDenied:
            return LecturaDependientes(None, "acceso_denegado")
        except psutil.NoSuchProcess:
            return LecturaDependientes(None, "proceso_no_existe")
        except (psutil.Error, OSError):
            return LecturaDependientes(None, "no_disponible")
