"""Raíz de composición: registro de harnesses con sus adaptadores concretos."""

from __future__ import annotations

from companion.adapters.agente_agy import AdaptadorAgy
from companion.adapters.agente_cli import AdaptadorClaude
from companion.adapters.agente_codex import AdaptadorCodex
from companion.adapters.agente_gemini import AdaptadorGemini
from companion.application.harnesses import Fabrica

# nombre del harness == nombre del ejecutable en PATH.
REGISTRO: dict[str, Fabrica] = {
    "claude": AdaptadorClaude,
    "codex": AdaptadorCodex,
    "gemini": AdaptadorGemini,
    "agy": AdaptadorAgy,
}
