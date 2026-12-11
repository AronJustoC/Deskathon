import pytest

from companion.adapters.machine_id_archivo import cargar_o_crear


def test_crea_y_reutiliza(tmp_path):
    ruta = tmp_path / "sub" / "machine_id"
    primero = cargar_o_crear(ruta)
    assert ruta.read_text() == f"{primero}\n"
    assert cargar_o_crear(ruta) == primero


def test_contenido_invalido(tmp_path):
    ruta = tmp_path / "machine_id"
    ruta.write_text("no-es-uuid")
    with pytest.raises(ValueError, match=str(ruta)):
        cargar_o_crear(ruta)
