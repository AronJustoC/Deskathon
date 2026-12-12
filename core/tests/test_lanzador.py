"""Pruebas del comando `penguin`."""

import socket

from companion import lanzador


def test_esperar_puerto_cerrado_vence(monkeypatch):
    with socket.socket() as libre:
        libre.bind(("127.0.0.1", 0))
        puerto = libre.getsockname()[1]
    assert lanzador._esperar_puerto(puerto, intentos=2) is False


def test_penguin_sin_interfaz_sale_con_error(monkeypatch, tmp_path, capsys):
    monkeypatch.setattr(lanzador, "_dir_ui", lambda: tmp_path / "no-existe")
    assert lanzador.main(["--no-browser"]) == 1
    assert "bun run build" in capsys.readouterr().err
