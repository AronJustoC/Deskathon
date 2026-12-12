"""Registro de harnesses y detección con `which` falso."""

from __future__ import annotations

from companion.adapters.agente_cli import AdaptadorClaude
from companion.application.harnesses import REGISTRO, detectar


def test_registro_solo_claude() -> None:
    assert REGISTRO == {"claude": AdaptadorClaude}


def test_detectar_devuelve_los_encontrados() -> None:
    assert detectar(lambda n: f"/usr/bin/{n}") == ["claude"]
    assert detectar(lambda _: None) == []


def test_detectar_con_registro_propio() -> None:
    registro = {"a": AdaptadorClaude, "b": AdaptadorClaude}
    assert detectar(lambda n: "x" if n == "b" else None, registro) == ["b"]
