"""Adaptador del agente vía Antigravity CLI (`agy --print`, no interactivo)."""

from __future__ import annotations

from companion.adapters.agente_cli import AdaptadorTexto


class AdaptadorAgy(AdaptadorTexto):
    harness = "agy"
    # Flags verificados con `agy --help`. `-p/--print` exige el prompt como
    # argumento ("empty prompt" con stdin); `--mode plan` evita editar archivos.
    # ponytail: límite de ~128 KiB por argumento en Linux.
    args = ("agy", "--output-format", "text", "--mode", "plan", "-p")

    def _comando(self, prompt: str) -> tuple[list[str], str]:
        return [*self.args, prompt], ""
