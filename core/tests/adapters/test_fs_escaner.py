from __future__ import annotations

import os

from companion.adapters.fs_escaner import (
    FsDirectoryScanner,
    FsPathResolver,
    raices_por_defecto,
)


def test_caches_sont_candidates_independent_of_domain_threshold(tmp_path):
    grande = tmp_path / "cache-grande"
    pequena = tmp_path / "cache-pequena"
    grande.mkdir()
    pequena.mkdir()
    (grande / "sparse").open("wb").truncate(600 * 1024 * 1024)
    (pequena / "sparse").open("wb").truncate(100 * 1024 * 1024)

    resultat = FsDirectoryScanner(
        [grande, pequena], tmp_path / "downloads"
    ).candidatos()

    assert [(c.nombre, c.tamano_bytes) for c in resultat.candidatos] == [
        ("cache-grande", 600 * 1024 * 1024),
        ("cache-pequena", 100 * 1024 * 1024),
    ]


def test_cache_skips_symlinked_directory(tmp_path):
    cache = tmp_path / "cache"
    grande = tmp_path / "grande"
    cache.mkdir()
    grande.mkdir()
    (grande / "sparse").open("wb").truncate(600 * 1024 * 1024)
    try:
        (cache / "enlace").symlink_to(grande, target_is_directory=True)
    except (OSError, NotImplementedError):
        return

    resultado = FsDirectoryScanner([cache], tmp_path / "downloads").candidatos()

    assert resultado.candidatos[0].tamano_bytes == 0


def test_downloads_only_includes_regular_files_at_top_level(tmp_path):
    downloads = tmp_path / "downloads"
    downloads.mkdir()
    (downloads / "archivo.bin").write_bytes(b"abc")
    subdir = downloads / "subdir"
    subdir.mkdir()
    (subdir / "grande").open("wb").truncate(600 * 1024 * 1024)
    try:
        (downloads / "enlace").symlink_to(downloads / "archivo.bin")
    except (OSError, NotImplementedError):
        pass

    resultado = FsDirectoryScanner([], downloads).candidatos()

    assert [(c.nombre, c.tamano_bytes) for c in resultado.candidatos] == [
        ("archivo.bin", 3)
    ]


def test_missing_root_returns_reason(tmp_path):
    resultado = FsDirectoryScanner(
        [tmp_path / "ausente"], tmp_path / "tambien-ausente"
    ).candidatos()
    assert resultado.candidatos == []
    assert resultado.razon is not None


def test_zero_timeout_returns_incomplete(tmp_path):
    cache = tmp_path / "cache"
    cache.mkdir()
    resultado = FsDirectoryScanner([cache], tmp_path / "downloads").candidatos(
        timeout_s=0
    )
    assert resultado.incompleto is True
    assert resultado.razon == "escaneo_incompleto"


def test_path_resolver_detects_git_and_database_paths(tmp_path):
    resolver = FsPathResolver()
    repo = tmp_path / "repo"
    repo.mkdir()
    (repo / ".git").mkdir()
    archivo = repo / "src" / "main.py"
    archivo.parent.mkdir()
    archivo.touch()
    assert resolver.es_repo_git(str(archivo))

    sqlite = tmp_path / "datos.sqlite"
    sqlite.touch()
    assert resolver.es_bd(str(sqlite))
    pg = tmp_path / "pgdata"
    pg.mkdir()
    (pg / "PG_VERSION").write_text("16")
    assert resolver.es_bd(str(pg / "base"))


def test_resolver_follows_symlink(tmp_path):
    target = tmp_path / "target"
    target.touch()
    link = tmp_path / "link"
    try:
        link.symlink_to(target)
    except (OSError, NotImplementedError):
        return
    assert FsPathResolver().resolver(str(link)) == os.path.realpath(target)


def _raices_linux(monkeypatch, home):
    monkeypatch.setattr("pathlib.Path.home", lambda: home)
    monkeypatch.delenv("XDG_CACHE_HOME", raising=False)
    return raices_por_defecto(sistema="Linux")[0]


def test_raices_navegador_linux_solo_cache(tmp_path, monkeypatch):
    default = tmp_path / ".cache/google-chrome/Default"
    (default / "Cache").mkdir(parents=True)
    (default / "Cookies").write_text("x")
    (default / "Login Data").write_text("x")
    (default / "Sessions").mkdir()

    raices = _raices_linux(monkeypatch, tmp_path)
    chrome = [r for r, e in raices if e == "Chrome (caché)"]

    assert chrome == [default / "Cache"]


def test_glob_perfiles_firefox(tmp_path, monkeypatch):
    for perfil in ("a.default", "b.work"):
        (tmp_path / ".cache/mozilla/firefox" / perfil / "cache2").mkdir(parents=True)

    raices = _raices_linux(monkeypatch, tmp_path)
    firefox = [r for r, e in raices if e == "Firefox (caché)"]

    assert len(firefox) == 2
    resultado = FsDirectoryScanner(raices, tmp_path / "dl").candidatos()
    assert [c.nombre for c in resultado.candidatos].count("Firefox (caché)") == 2


def test_perfil_symlink_se_ignora(tmp_path, monkeypatch):
    destino = tmp_path / "otro"
    destino.mkdir()
    perfil = tmp_path / ".cache/chromium/Default"
    perfil.mkdir(parents=True)
    try:
        (perfil / "Cache").symlink_to(destino, target_is_directory=True)
    except (OSError, NotImplementedError):
        return

    raices = _raices_linux(monkeypatch, tmp_path)

    assert not [r for r, e in raices if e == "Chromium (caché)"]


def _raices_so(monkeypatch, home, sistema, local=None):
    monkeypatch.setattr("pathlib.Path.home", lambda: home)
    if local is not None:
        monkeypatch.setenv("LOCALAPPDATA", str(local))
    return raices_por_defecto(sistema=sistema)[0]


def test_raices_mac_chrome_y_firefox(tmp_path, monkeypatch):
    base = tmp_path / "Library/Caches"
    chrome = base / "Google/Chrome/Default/Cache"
    firefox = base / "Firefox/Profiles/abc.default/cache2"
    chrome.mkdir(parents=True)
    firefox.mkdir(parents=True)

    raices = _raices_so(monkeypatch, tmp_path, "Darwin")

    assert (chrome, "Chrome (caché)") in raices
    assert (firefox, "Firefox (caché)") in raices


def test_raices_windows_chrome_y_firefox(tmp_path, monkeypatch):
    local = tmp_path / "Local"
    chrome = local / "Google/Chrome/User Data/Default/Cache"
    firefox = local / "Mozilla/Firefox/Profiles/abc.default/cache2"
    chrome.mkdir(parents=True)
    firefox.mkdir(parents=True)

    raices = _raices_so(monkeypatch, tmp_path, "Windows", local)

    assert (chrome, "Chrome (caché)") in raices
    assert (firefox, "Firefox (caché)") in raices


def test_windows_no_sale_de_caches(tmp_path, monkeypatch):
    local = tmp_path / "Local"
    perfil = local / "Google/Chrome/User Data/Default"
    (perfil / "Cache").mkdir(parents=True)
    (perfil / "Cookies").write_text("x")
    (perfil / "Login Data").write_text("x")
    ff = local / "Mozilla/Firefox/Profiles/p"
    (ff / "cache2").mkdir(parents=True)
    (ff / "logins.json").write_text("x")

    raices = _raices_so(monkeypatch, tmp_path, "Windows", local)
    resultado = FsDirectoryScanner(raices, tmp_path / "dl").candidatos()

    rutas = [c.ruta for c in resultado.candidatos]
    assert rutas
    assert not any(
        n in r for r in rutas for n in ("Cookies", "Login Data", "logins.json")
    )


def test_nunca_sale_de_config(tmp_path, monkeypatch):
    (tmp_path / ".config/google-chrome/Default/Cache").mkdir(parents=True)
    (tmp_path / ".mozilla/firefox/p/cache2").mkdir(parents=True)
    (tmp_path / ".cache/mozilla/firefox/p/cache2").mkdir(parents=True)
    (tmp_path / ".cache/mozilla/firefox/p/key4.db").write_text("x")

    raices = _raices_linux(monkeypatch, tmp_path)
    resultado = FsDirectoryScanner(raices, tmp_path / "dl").candidatos()

    rutas = [c.ruta for c in resultado.candidatos]
    assert rutas
    assert not any(".config" in r or ".mozilla" in r for r in rutas)
