"""Detección de harnesses con `which` falso."""

from __future__ import annotations

from companion.adapters.agente_cli import AdaptadorClaude
from companion.application.harnesses import detectar


def test_detectar_devuelve_los_encontrados() -> None:
    registro = {"a": AdaptadorClaude, "b": AdaptadorClaude}
    assert detectar(lambda n: f"/usr/bin/{n}", registro) == ["a", "b"]
    assert detectar(lambda _: None, registro) == []


def test_detectar_con_registro_propio() -> None:
    registro = {"a": AdaptadorClaude, "b": AdaptadorClaude}
    assert detectar(lambda n: "x" if n == "b" else None, registro) == ["b"]
