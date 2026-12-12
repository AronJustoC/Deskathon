from companion.domain.textos import formatear_tamano, riesgo, textos


def test_riesgo_sin_procesos_abiertos() -> None:
    assert riesgo("cache", 0) == "bajo"
    assert riesgo("instalador", 0) == "bajo"
    assert riesgo("archivo_grande", 0) == "medio"


def test_riesgo_con_procesos_abiertos() -> None:
    assert riesgo("cache", 1) == "alto"
    assert riesgo("instalador", 2) == "alto"
    assert riesgo("archivo_grande", 3) == "alto"


def test_riesgo_con_procesos_desconocidos() -> None:
    assert riesgo("cache", None) == "medio"
    assert riesgo("instalador", None) == "medio"
    assert riesgo("archivo_grande", None) == "medio"


def test_formatear_tamano() -> None:
    assert formatear_tamano(2_147_483_648) == "2 GB"
    assert formatear_tamano(int(1.5 * 1024**3)) == "1.5 GB"
    assert formatear_tamano(600 * 1024**2) == "600 MB"


def test_textos_por_tipo() -> None:
    for tipo in ("cache", "instalador", "archivo_grande"):
        beneficio, riesgo_txt = textos(tipo, 2_147_483_648, "elemento")
        assert beneficio
        assert riesgo_txt
        assert "2 GB" in beneficio
        assert beneficio.endswith(".")
        assert riesgo_txt.endswith(".")


def test_texto_riesgo_cache_navegador() -> None:
    _, riesgo_txt = textos("cache", 2_147_483_648, "Chrome (caché)")
    assert riesgo_txt == (
        "las páginas cargarán más lento la primera vez; "
        "sesiones y contraseñas no se tocan"
    )
    _, riesgo_txt = textos("cache", 2_147_483_648, "Firefox (caché)")
    assert riesgo_txt.startswith("las páginas cargarán más lento")


def test_texto_cache_normal_sin_cambio() -> None:
    _, riesgo_txt = textos("cache", 2_147_483_648, "npm (caché)")
    assert riesgo_txt == "Las próximas ejecuciones o instalaciones serán más lentas."
    _, riesgo_txt = textos("cache", 2_147_483_648, "Chrome")
    assert riesgo_txt == "Las próximas ejecuciones o instalaciones serán más lentas."
