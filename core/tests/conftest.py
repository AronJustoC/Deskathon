from pathlib import Path

import pytest


@pytest.fixture(autouse=True)
def aislar_home(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Aísla las rutas de usuario y XDG para que las pruebas no toquen el HOME real."""
    home = tmp_path / "home"
    home.mkdir(parents=True, exist_ok=True)
    monkeypatch.setenv("HOME", str(home))
    monkeypatch.setenv("USERPROFILE", str(home))
    monkeypatch.setenv("XDG_DATA_HOME", str(tmp_path / "xdg_data"))
    monkeypatch.setenv("XDG_CONFIG_HOME", str(tmp_path / "xdg_config"))
    monkeypatch.setenv("LOCALAPPDATA", str(tmp_path / "localappdata"))
    return home
