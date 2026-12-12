from __future__ import annotations

import os

from companion.adapters.fs_escaner import FsDirectoryScanner, FsPathResolver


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
