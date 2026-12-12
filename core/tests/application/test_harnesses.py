"""Registro de harnesses y detección con `which` falso."""

from __future__ import annotations

from companion.adapters.agente_agy import AdaptadorAgy
from companion.adapters.agente_cli import AdaptadorClaude
from companion.adapters.agente_codex import AdaptadorCodex
from companion.adapters.agente_gemini import AdaptadorGemini
from companion.adapters.agente_opencode import AdaptadorOpencode
from companion.application.harnesses import REGISTRO, detectar


def test_registro_con_los_cinco_harness() -> None:
    assert REGISTRO == {
        "claude": AdaptadorClaude,
        "codex": AdaptadorCodex,
        "opencode": AdaptadorOpencode,
        "gemini": AdaptadorGemini,
        "agy": AdaptadorAgy,
    }


def test_detectar_devuelve_los_encontrados() -> None:
    assert detectar(lambda n: f"/usr/bin/{n}") == list(REGISTRO)
    assert detectar(lambda _: None) == []


def test_detectar_con_registro_propio() -> None:
    registro = {"a": AdaptadorClaude, "b": AdaptadorClaude}
    assert detectar(lambda n: "x" if n == "b" else None, registro) == ["b"]
