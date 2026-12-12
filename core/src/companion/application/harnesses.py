"""Detección de cuáles harnesses de agente están instalados."""

from __future__ import annotations

from collections.abc import Callable, Mapping

from companion.application.ports import AnalisisAgentePort

Fabrica = Callable[[], AnalisisAgentePort]


def detectar(
    which: Callable[[str], str | None], registro: Mapping[str, Fabrica]
) -> list[str]:
    """Nombres del registro cuyo ejecutable `which` encuentra."""
    return [nombre for nombre in registro if which(nombre)]
