import json

from companion.application.analizar_con_agente import construir_prompt, validar_salida
from companion.contract.report_v1 import ReportV1


def _snapshot() -> ReportV1:
    return ReportV1.model_validate(
        {
            "schema": "report@1",
            "generado_en": "2026-12-12T10:00:00+00:00",
            "machine_id": "11111111-1111-4111-8111-111111111111",
            "report_id": "22222222-2222-4222-8222-222222222222",
            "so": "linux",
            "cpu": {"porcentaje": 42.0, "nucleos": 8},
            "ram": {"usado_bytes": 8_000, "total_bytes": 16_000},
            "disco": {
                "libre_bytes": 1,
                "total_bytes": 2,
                "punto_montaje": "/home/aron",
            },
            "procesos": {
                "total": 1,
                "top": [
                    {
                        "pid": 10,
                        "nombre": "firefox",
                        "cpu_porcentaje": 90.0,
                        "memoria_bytes": 1_000,
                        "create_time": None,
                    }
                ],
            },
            "recomendaciones": [
                {
                    "id": "rec-cache",
                    "tipo": "cache",
                    "ruta": "/home/aron/.cache/foo",
                    "tamano_bytes": 500,
                    "riesgo": "bajo",
                    "beneficio_texto": "libera /home/aron/.cache/foo",
                    "riesgo_texto": "ninguno",
                    "consecuencias": None,
                }
            ],
            "cuarentena": None,
            "no_disponible": {},
            "recomendaciones_sistema": [
                {
                    "id": "sys-ff",
                    "tipo": "cpu_sostenida",
                    "proceso": {"pid": 10, "nombre": "firefox", "create_time": None},
                    "pid_padre": None,
                    "metrica": "cpu_porcentaje_nucleo",
                    "valor": 90.0,
                    "umbral": 80.0,
                    "ventana_s": 30,
                    "accion": "renice",
                    "reversible": True,
                    "riesgo": "bajo",
                    "beneficio_texto": "baja CPU",
                    "riesgo_texto": "ninguno",
                }
            ],
        }
    )


def _prop(
    rec_id: str = "sys-ff", accion: str = "renice", orden: int = 1
) -> dict[str, object]:
    return {
        "recomendacion_id": rec_id,
        "accion": accion,
        "justificacion": "motivo",
        "orden": orden,
    }


def _salida(*propuestas: dict[str, object]) -> str:
    return json.dumps({"propuestas": list(propuestas)})


def test_json_valido() -> None:
    r = validar_salida(
        _salida(_prop(), _prop("rec-cache", "solo_informar", 2)), _snapshot(), "x"
    )
    assert r.error is None
    assert [p.recomendacion_id for p in r.propuestas] == ["sys-ff", "rec-cache"]


def test_id_inventado_se_descarta() -> None:
    r = validar_salida(_salida(_prop("inventado"), _prop()), _snapshot(), "x")
    assert r.error is None
    assert [p.recomendacion_id for p in r.propuestas] == ["sys-ff"]


def test_accion_fuera_de_enum_se_descarta() -> None:
    r = validar_salida(_salida(_prop(accion="rm_rf"), _prop(orden=2)), _snapshot(), "x")
    assert r.error is None
    assert len(r.propuestas) == 1 and r.propuestas[0].orden == 2


def test_mover_a_cuarentena_solo_para_archivos_de_disco() -> None:
    r = validar_salida(
        _salida(
            _prop("rec-cache", "mover_a_cuarentena", 1),
            _prop("sys-ff", "mover_a_cuarentena", 2),
        ),
        _snapshot(),
        "x",
    )
    assert r.error is None
    assert [(p.recomendacion_id, p.accion) for p in r.propuestas] == [
        ("rec-cache", "mover_a_cuarentena")
    ]


def test_prompt_lista_mover_a_cuarentena() -> None:
    assert "mover_a_cuarentena" in construir_prompt(_snapshot())


def test_todo_invalido_devuelve_error() -> None:
    r = validar_salida(_salida(_prop("inventado")), _snapshot(), "claude")
    assert r.propuestas == []
    assert r.error and r.error.startswith("claude:")


def test_texto_con_basura_alrededor_del_json() -> None:
    texto = f"Claro, aquí va {{no es json}} el análisis:\n```json\n{_salida(_prop())}\n```\nFin."
    r = validar_salida(texto, _snapshot(), "x")
    assert r.error is None
    assert len(r.propuestas) == 1


def test_json_roto_devuelve_error() -> None:
    r = validar_salida('{"propuestas": [{"recomendacion_id": ', _snapshot(), "x")
    assert r.propuestas == []
    assert r.error


def test_sin_json_o_forma_incorrecta_devuelve_error() -> None:
    for texto in ("", "solo texto", '{"otra": 1}', '{"propuestas": "no"}'):
        r = validar_salida(texto, _snapshot(), "x")
        assert r.propuestas == [] and r.error, texto


def test_construir_prompt_sin_rutas_de_usuario() -> None:
    prompt = construir_prompt(_snapshot())
    assert "/home/" not in prompt
    assert "C:\\Users" not in prompt
    assert "firefox" in prompt
    assert "sys-ff" in prompt and "rec-cache" in prompt
    assert "solo_informar" in prompt


def test_construir_prompt_filtra_rutas_en_nombres() -> None:
    snap = _snapshot()
    assert snap.procesos and snap.procesos.top
    snap.procesos.top[0].nombre = "/home/aron/bin/app C:\\Users\\aron\\app.exe"
    prompt = construir_prompt(snap)
    assert "/home/" not in prompt
    assert "aron" not in prompt
