import hashlib
import os
import shutil
from pathlib import Path
from types import SimpleNamespace

import pytest

from companion.adapters.cuarentena_fs import FsQuarantine
from companion.application.errores import ErrorAplicacion
from companion.contract.api_v1 import CodigoError


def _digest(path: Path) -> str:
    digest = hashlib.sha256()
    if path.is_file():
        digest.update(path.read_bytes())
    else:
        for item in sorted(path.rglob("*")):
            digest.update(item.relative_to(path).as_posix().encode())
            if item.is_file():
                digest.update(item.read_bytes())
    return digest.hexdigest()


def test_mueve_y_restaura_archivo_y_directorio_persistiendo_registro(
    tmp_path: Path,
) -> None:
    raiz = tmp_path / "cuarentena"
    archivo = tmp_path / "foto.png"
    archivo.write_bytes(b"contenido de imagen")
    carpeta = tmp_path / "carpeta"
    carpeta.mkdir()
    (carpeta / "uno.txt").write_text("uno", encoding="utf-8")
    (carpeta / "sub").mkdir()
    (carpeta / "sub" / "dos.txt").write_text("dos", encoding="utf-8")
    hashes = {_p: _digest(_p) for _p in (archivo, carpeta)}
    adapter = FsQuarantine(raiz)

    entrada_archivo = adapter.mover(str(archivo), adapter.destino("p1", "a"))
    assert not archivo.exists()
    assert len(FsQuarantine(raiz).listar()) == 1
    restaurada_archivo = Path(
        FsQuarantine(raiz).restaurar(entrada_archivo.id_cuarentena)
    )
    assert restaurada_archivo == archivo
    assert _digest(restaurada_archivo) == hashes[archivo]
    assert FsQuarantine(raiz).listar() == []

    entrada_carpeta = adapter.mover(str(carpeta), adapter.destino("p1", "b"))
    assert len(FsQuarantine(raiz).listar()) == 1
    restaurada_carpeta = Path(
        FsQuarantine(raiz).restaurar(entrada_carpeta.id_cuarentena)
    )
    assert _digest(restaurada_carpeta) == hashes[carpeta]
    assert FsQuarantine(raiz).listar() == []


def test_restaurar_si_original_esta_ocupado_no_sobrescribe(tmp_path: Path) -> None:
    raiz = tmp_path / "q"
    original = tmp_path / "foto.png"
    original.write_bytes(b"original")
    adapter = FsQuarantine(raiz)
    entrada = adapter.mover(str(original), adapter.destino("p", "r"))
    original.write_bytes(b"nuevo")

    result = Path(adapter.restaurar(entrada.id_cuarentena))

    assert result == tmp_path / "foto (restaurado).png"
    assert result.read_bytes() == b"original"
    assert original.read_bytes() == b"nuevo"


def test_fallo_os_replace_revierte_movimiento_y_conserva_registro(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    raiz = tmp_path / "q"
    original = tmp_path / "dato.txt"
    original.write_text("seguro", encoding="utf-8")
    adapter = FsQuarantine(raiz)
    monkeypatch.setattr(
        os, "replace", lambda *_args: (_ for _ in ()).throw(OSError("fallo replace"))
    )

    with pytest.raises(OSError, match="fallo replace"):
        adapter.mover(str(original), adapter.destino("p", "r"))

    assert original.read_text(encoding="utf-8") == "seguro"
    assert list((raiz).glob("registro-*.tmp")) == []
    monkeypatch.undo()
    assert FsQuarantine(raiz).listar() == []


def test_restaurar_id_desconocido_lanza_error_de_elemento_no_encontrado(
    tmp_path: Path,
) -> None:
    with pytest.raises(ErrorAplicacion) as exc_info:
        FsQuarantine(tmp_path / "q").restaurar("q-desconocido")
    assert exc_info.value.codigo == CodigoError.ELEMENTO_NO_ENCONTRADO


def test_restaurar_rechaza_ruta_fuera_de_la_raiz(tmp_path: Path) -> None:
    import json

    raiz = tmp_path / "q"
    original = tmp_path / "doc.txt"
    original.write_bytes(b"x")
    adapter = FsQuarantine(raiz)
    entrada = adapter.mover(str(original), adapter.destino("p", "r"))
    fuera = tmp_path / "fuera.txt"
    fuera.write_bytes(b"y")
    registro = raiz / "registro.json"
    datos = json.loads(registro.read_text())
    datos[0]["ruta_cuarentena"] = str(fuera)
    registro.write_text(json.dumps(datos))

    with pytest.raises(ErrorAplicacion) as exc_info:
        adapter.restaurar(entrada.id_cuarentena)

    assert exc_info.value.codigo == CodigoError.ACCESO_DENEGADO
    assert fuera.read_bytes() == b"y"


def test_espacio_insuficiente_entre_volumenes_no_mueve_origen(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    origen = tmp_path / "origen.txt"
    origen.write_bytes(b"contenido")
    destino = tmp_path / "q" / "destino"
    real_stat = os.stat

    def stat(
        path: os.PathLike[str] | str, *args: object, **kwargs: object
    ) -> os.stat_result:
        result = real_stat(path, *args, **kwargs)
        if Path(path) == origen:
            values = list(result)
            values[2] = 10
            return os.stat_result(values)
        if Path(path) == destino.parent:
            values = list(result)
            values[2] = 20
            return os.stat_result(values)
        return result

    monkeypatch.setattr(os, "stat", stat)
    monkeypatch.setattr(
        shutil, "disk_usage", lambda _path: SimpleNamespace(total=100, used=99, free=1)
    )

    with pytest.raises(ErrorAplicacion) as exc_info:
        FsQuarantine(tmp_path / "q").mover(str(origen), str(destino))

    assert exc_info.value.codigo == CodigoError.FUERA_DE_DISCO
    assert origen.read_bytes() == b"contenido"
    assert not destino.exists()
