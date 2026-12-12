"""Adaptador del agente vía Gemini CLI (`gemini -p`, modo headless)."""

from __future__ import annotations

from companion.adapters.agente_cli import AdaptadorTexto


class AdaptadorGemini(AdaptadorTexto):
    harness = "gemini"
    # Flags verificados con `gemini --help`. `-p` se añade al stdin, así que el
    # prompt completo viaja por stdin y `-p` lleva solo la instrucción de cierre.
    args = (
        "gemini",
        "--skip-trust",
        "--approval-mode",
        "plan",
        "-o",
        "text",
        "-p",
        "Sigue las instrucciones recibidas y responde solo con el JSON pedido.",
    )
