"""Adaptador del agente vía Codex CLI (`codex exec`, no interactivo)."""

from __future__ import annotations

from companion.adapters.agente_cli import AdaptadorTexto


class AdaptadorCodex(AdaptadorTexto):
    harness = "codex"
    # Flags verificados con `codex exec --help`; `-` lee el prompt de stdin y la
    # respuesta final sale por stdout (el progreso va a stderr).
    args = (
        "codex",
        "exec",
        "--skip-git-repo-check",
        "--ephemeral",
        "--sandbox",
        "read-only",
        "-",
    )
