"""Adaptador del agente vía opencode (`opencode run`, no interactivo)."""

from __future__ import annotations

from companion.adapters.agente_cli import AdaptadorTexto


class AdaptadorOpencode(AdaptadorTexto):
    harness = "opencode"
    # Flags verificados con `opencode run --help`. `run` no documenta stdin: el
    # mensaje va como argumento posicional. Salida `default` (texto formateado).
    # ponytail: límite de ~128 KiB por argumento en Linux; si el snapshot lo
    # supera, usar `-f <archivo>` con un temporal.
    args = ("opencode", "run", "--pure", "--format", "default")

    def _comando(self, prompt: str) -> tuple[list[str], str]:
        return [*self.args, prompt], ""
