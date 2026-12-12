from __future__ import annotations

from pathlib import Path

import pytest

from companion.adapters.cuarentena_fs import FsQuarantine, raiz_cuarentena_por_defecto
from companion.cli import main


def test_cli_quarantine_vacia(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["quarantine"]) == 0
    captured = capsys.readouterr()
    assert "vacía" in captured.out.lower()


def test_cli_quarantine_y_list_con_elementos(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    archivo = tmp_path / "nota.txt"
    archivo.write_text("contenido de prueba", encoding="utf-8")

    cuarentena = FsQuarantine(raiz_cuarentena_por_defecto())
    entrada = cuarentena.mover(str(archivo), cuarentena.destino("plan-1", "rec-1"))

    for subcomando in ("quarantine", "list"):
        assert main([subcomando]) == 0
        captured = capsys.readouterr()
        assert entrada.id_cuarentena in captured.out
        assert entrada.ruta_original in captured.out
        assert f"Total: {entrada.tamano_bytes} bytes en 1 elementos." in captured.out


def test_cli_restore_restaura_archivo(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    contenido = "texto original para restaurar\n"
    archivo = tmp_path / "documento.txt"
    archivo.write_text(contenido, encoding="utf-8")

    cuarentena = FsQuarantine(raiz_cuarentena_por_defecto())
    entrada = cuarentena.mover(str(archivo), cuarentena.destino("plan-1", "rec-1"))
    assert not archivo.exists()

    assert main(["restore", entrada.id_cuarentena]) == 0
    captured = capsys.readouterr()
    assert entrada.ruta_original in captured.out

    assert archivo.exists()
    assert archivo.read_text(encoding="utf-8") == contenido
    assert cuarentena.listar() == []

    assert main(["quarantine"]) == 0
    assert "vacía" in capsys.readouterr().out.lower()


def test_cli_restore_desconocido_devuelve_error(
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert main(["restore", "q-no-existe"]) == 1
    captured = capsys.readouterr()
    assert "elemento_no_encontrado" in captured.err
