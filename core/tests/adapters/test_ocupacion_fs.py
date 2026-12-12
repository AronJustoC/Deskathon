"""FsOcupacionDisco sobre un home temporal."""

from __future__ import annotations

from pathlib import Path

from companion.adapters.ocupacion_fs import SUELTOS, FsOcupacionDisco


def _archivo(ruta: Path, n: int) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_bytes(b"x" * n)


def test_suma_recursiva_orden_y_sueltos(tmp_path: Path) -> None:
    _archivo(tmp_path / "a" / "x" / "f1", 100)
    _archivo(tmp_path / "a" / "f2", 50)
    _archivo(tmp_path / "b" / "f3", 400)
    _archivo(tmp_path / "suelto.txt", 200)
    resultado = FsOcupacionDisco().top(str(tmp_path))
    assert resultado is not None
    carpetas, incompleto = resultado
    assert [(c.nombre, c.bytes) for c in carpetas] == [
        ("b", 400),
        (SUELTOS, 200),
        ("a", 150),
    ]
    assert incompleto is False


def test_maximo_seis(tmp_path: Path) -> None:
    for i in range(9):
        _archivo(tmp_path / f"d{i}" / "f", (i + 1) * 10)
    carpetas, _ = FsOcupacionDisco().top(str(tmp_path)) or ([], False)
    assert [c.nombre for c in carpetas] == ["d8", "d7", "d6", "d5", "d4", "d3"]


def test_symlink_no_se_sigue(tmp_path: Path) -> None:
    afuera = tmp_path / "afuera"
    _archivo(afuera / "grande", 5_000)
    home = tmp_path / "home"
    _archivo(home / "real" / "f", 10)
    (home / "enlace").symlink_to(afuera, target_is_directory=True)
    (home / "real" / "dentro").symlink_to(afuera, target_is_directory=True)
    carpetas, _ = FsOcupacionDisco().top(str(home)) or ([], False)
    assert [(c.nombre, c.bytes) for c in carpetas] == [("real", 10)]


def test_incompleto_por_tope(tmp_path: Path) -> None:
    for i in range(20):
        _archivo(tmp_path / "d" / f"f{i}", 1)
    resultado = FsOcupacionDisco(max_entradas=5).top(str(tmp_path))
    assert resultado is not None
    assert resultado[1] is True


def test_incompleto_por_tiempo(tmp_path: Path) -> None:
    _archivo(tmp_path / "d" / "f", 1)
    resultado = FsOcupacionDisco(segundos=-1).top(str(tmp_path))
    assert resultado is not None
    assert resultado[1] is True


def test_home_inexistente_devuelve_none(tmp_path: Path) -> None:
    assert FsOcupacionDisco().top(str(tmp_path / "nada")) is None
