"""Adaptador de ocupación de disco: suma el tamaño de cada hijo directo del home."""

from __future__ import annotations

import os
import time

from companion.application.ports import CarpetaOcupada

TOP = 6
SUELTOS = "Archivos sueltos"


class _Presupuesto:
    def __init__(self, segundos: float, max_entradas: int) -> None:
        self.limite = time.monotonic() + segundos
        self.restantes = max_entradas
        self.agotado = False

    def gastar(self) -> bool:
        """Cuenta una entrada; False cuando se acabó el tiempo o el tope."""
        if self.restantes <= 0 or time.monotonic() > self.limite:
            self.agotado = True
        self.restantes -= 1
        return not self.agotado


class FsOcupacionDisco:
    def __init__(self, segundos: float = 5.0, max_entradas: int = 200_000) -> None:
        self._segundos = segundos
        self._max_entradas = max_entradas

    def top(self, home: str) -> tuple[list[CarpetaOcupada], bool] | None:
        presupuesto = _Presupuesto(self._segundos, self._max_entradas)
        try:
            hijos = list(os.scandir(home))
        except OSError:
            return None
        carpetas: list[CarpetaOcupada] = []
        sueltos = 0
        for hijo in hijos:
            if presupuesto.agotado or not presupuesto.gastar():
                break
            try:
                if hijo.is_symlink():
                    continue
                if hijo.is_dir(follow_symlinks=False):
                    carpetas.append(
                        CarpetaOcupada(hijo.name, _medir(hijo.path, presupuesto))
                    )
                elif hijo.is_file(follow_symlinks=False):
                    sueltos += hijo.stat(follow_symlinks=False).st_size
            except OSError:
                continue
        carpetas.append(CarpetaOcupada(SUELTOS, sueltos))
        carpetas = [c for c in carpetas if c.bytes > 0]
        carpetas.sort(key=lambda c: c.bytes, reverse=True)
        return carpetas[:TOP], presupuesto.agotado


def _medir(raiz: str, presupuesto: _Presupuesto) -> int:
    """Suma archivos regulares bajo `raiz` sin seguir symlinks; ignora errores de permisos."""
    total = 0
    pila = [raiz]
    while pila and not presupuesto.agotado:
        try:
            with os.scandir(pila.pop()) as it:
                for e in it:
                    if not presupuesto.gastar():
                        return total
                    try:
                        if e.is_symlink():
                            continue
                        if e.is_dir(follow_symlinks=False):
                            pila.append(e.path)
                        elif e.is_file(follow_symlinks=False):
                            total += e.stat(follow_symlinks=False).st_size
                    except OSError:
                        continue
        except OSError:
            continue
    return total
