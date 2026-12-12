"""Registro de harnesses de agente y detección de cuáles están instalados."""

from __future__ import annotations

from collections.abc import Callable, Mapping

from companion.adapters.agente_agy import AdaptadorAgy
from companion.adapters.agente_cli import AdaptadorClaude
from companion.adapters.agente_codex import AdaptadorCodex
from companion.adapters.agente_gemini import AdaptadorGemini
from companion.adapters.agente_opencode import AdaptadorOpencode
from companion.application.ports import AnalisisAgentePort

Fabrica = Callable[[], AnalisisAgentePort]

# nombre del harness == nombre del ejecutable en PATH.
REGISTRO: dict[str, Fabrica] = {
    "claude": AdaptadorClaude,
    "codex": AdaptadorCodex,
    "opencode": AdaptadorOpencode,
    "gemini": AdaptadorGemini,
    "agy": AdaptadorAgy,
}


def detectar(
    which: Callable[[str], str | None], registro: Mapping[str, Fabrica] = REGISTRO
) -> list[str]:
    """Nombres del registro cuyo ejecutable `which` encuentra."""
    return [nombre for nombre in registro if which(nombre)]
