"""Borrado definitivo desde cuarentena: eliminar uno y vaciar todo."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from companion.adapters.cuarentena_fs import FsQuarantine
from companion.application.errores import ErrorAplicacion
from companion.contract.api_v1 import CodigoError


def _mover(adapter: FsQuarantine, origen: Path, plan: str) -> str:
    entrada = adapter.mover(str(origen), adapter.destino(plan, origen.name))
    return entrada.id_cuarentena


def test_eliminar_borra_elemento_y_su_entrada(tmp_path: Path) -> None:
    raiz = tmp_path / "cuarentena"
    archivo = tmp_path / "cache.bin"
    archivo.write_bytes(b"x" * 1000)
    adapter = FsQuarantine(raiz)
    id_q = _mover(adapter, archivo, "p1")
    ruta_q = Path(adapter.destino("p1", "cache.bin"))

    liberados = adapter.eliminar(id_q)

    assert liberados == 1000
    assert not ruta_q.exists()
    assert adapter.listar() == []


def test_eliminar_id_desconocido_lanza_elemento_no_encontrado(tmp_path: Path) -> None:
    adapter = FsQuarantine(tmp_path / "cuarentena")
    with pytest.raises(ErrorAplicacion) as exc:
        adapter.eliminar("q-inexistente")
    assert exc.value.codigo == CodigoError.ELEMENTO_NO_ENCONTRADO


def test_eliminar_directorio_completo(tmp_path: Path) -> None:
    carpeta = tmp_path / "cache"
    (carpeta / "sub").mkdir(parents=True)
    (carpeta / "sub" / "a.txt").write_text("a", encoding="utf-8")
    adapter = FsQuarantine(tmp_path / "cuarentena")
    id_q = _mover(adapter, carpeta, "p1")

    adapter.eliminar(id_q)

    assert not Path(adapter.destino("p1", "cache")).exists()
    assert adapter.listar() == []


def test_eliminar_enlace_no_toca_el_destino_del_enlace(tmp_path: Path) -> None:
    objetivo = tmp_path / "fuera.txt"
    objetivo.write_text("no tocar", encoding="utf-8")
    adapter = FsQuarantine(tmp_path / "cuarentena")
    enlace = tmp_path / "enlace"
    enlace.symlink_to(objetivo)
    id_q = _mover(adapter, enlace, "p1")

    adapter.eliminar(id_q)

    assert objetivo.read_text(encoding="utf-8") == "no tocar"
    assert not Path(adapter.destino("p1", "enlace")).is_symlink()


def test_eliminar_rechaza_entrada_fuera_de_la_raiz(tmp_path: Path) -> None:
    raiz = tmp_path / "cuarentena"
    raiz.mkdir()
    fuera = tmp_path / "importante.txt"
    fuera.write_text("datos", encoding="utf-8")
    registro = [
        {
            "id_cuarentena": "q-mal",
            "ruta_original": "/x",
            "tamano_bytes": 5,
            "movido_en": "2026-12-12T00:00:00+00:00",
            "ruta_cuarentena": str(fuera),
        }
    ]
    (raiz / "registro.json").write_text(json.dumps(registro), encoding="utf-8")
    adapter = FsQuarantine(raiz)

    with pytest.raises(ErrorAplicacion) as exc:
        adapter.eliminar("q-mal")

    assert exc.value.codigo == CodigoError.ACCESO_DENEGADO
    assert fuera.read_text(encoding="utf-8") == "datos"


def test_eliminar_rechaza_ruta_que_termina_en_punto_punto(tmp_path: Path) -> None:
    raiz = tmp_path / "cuarentena"
    raiz.mkdir()
    hermano = tmp_path / "hermano.txt"
    hermano.write_text("no tocar", encoding="utf-8")
    registro = [
        {
            "id_cuarentena": "q-dd",
            "ruta_original": "/x",
            "tamano_bytes": 5,
            "movido_en": "2026-12-12T00:00:00+00:00",
            "ruta_cuarentena": str(raiz / ".."),
        }
    ]
    (raiz / "registro.json").write_text(json.dumps(registro), encoding="utf-8")
    adapter = FsQuarantine(raiz)

    with pytest.raises(ErrorAplicacion) as exc:
        adapter.eliminar("q-dd")

    assert exc.value.codigo == CodigoError.ACCESO_DENEGADO
    assert hermano.read_text(encoding="utf-8") == "no tocar"
    assert raiz.is_dir()


def test_vaciar_borra_todo_y_deja_registro_vacio(tmp_path: Path) -> None:
    adapter = FsQuarantine(tmp_path / "cuarentena")
    for nombre in ("a.bin", "b.bin"):
        archivo = tmp_path / nombre
        archivo.write_bytes(b"y" * 10)
        _mover(adapter, archivo, "p1")

    eliminados, liberados = adapter.vaciar()

    assert (eliminados, liberados) == (2, 20)
    assert adapter.listar() == []
    assert not Path(adapter.destino("p1", "a.bin")).exists()


def test_vaciar_sin_elementos_no_falla(tmp_path: Path) -> None:
    adapter = FsQuarantine(tmp_path / "cuarentena")
    assert adapter.vaciar() == (0, 0)
    assert adapter.listar() == []
