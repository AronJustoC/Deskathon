from companion.domain.reglas import (
    clasificar,
    es_protegida,
    id_recomendacion,
    supera_umbral,
)


def test_umbral_bytes():
    assert not supera_umbral(499 * 1024 * 1024)
    assert supera_umbral(500 * 1024 * 1024)


def test_protege_rutas_sensibles():
    home = "/home/u"
    quarantine = "/home/u/.companion/quarantine"
    for path in (
        "/home/u/.ssh/x",
        "/home/u/.claude",
        "/home/u/.codex",
        quarantine,
        quarantine + "/archivo",
        "/etc/passwd",
        "/",
    ):
        assert es_protegida(path, home, quarantine, False, False)
    assert es_protegida("/tmp/repo", home, quarantine, True, False)
    assert es_protegida("/tmp/db", home, quarantine, False, True)


def test_permite_cache_y_restringe_raices_permitidas():
    home = "/home/u"
    quarantine = "/home/u/.companion/quarantine"
    assert not es_protegida("/home/u/.cache/pip", home, quarantine, False, False)
    allowed = ("/home/u/.cache/pip", "/home/u/Downloads")
    assert es_protegida(
        "/home/u/Documentos/algo", home, quarantine, False, False, allowed
    )
    assert not es_protegida(
        "/home/u/.cache/pip", home, quarantine, False, False, allowed
    )


def test_clasificar():
    assert clasificar("descargas", "paquete.deb") == "instalador"
    assert clasificar("descargas", "paquete.AppImage") == "instalador"
    assert clasificar("descargas", "video.mkv") == "archivo_grande"
    assert clasificar("cache", "paquete.deb") == "cache"


def test_id_recomendacion_determinista_y_distintivo():
    result = id_recomendacion("cache", "/home/u/.cache/pip")
    assert result == id_recomendacion("cache", "/home/u/.cache/pip")
    assert result != id_recomendacion("cache", "/home/u/Downloads")
    assert result != id_recomendacion("instalador", "/home/u/.cache/pip")
    assert result.startswith("rec-")
    assert len(result) == 16


def test_umbral_cache_100mb():
    mb = 1024 * 1024
    assert supera_umbral(150 * mb, "cache")
    assert not supera_umbral(150 * mb, "descargas")
    assert not supera_umbral(99 * mb, "cache")
