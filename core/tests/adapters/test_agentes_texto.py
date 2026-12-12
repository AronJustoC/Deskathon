import json

import pytest
from test_agente_cli import _JSON, _snapshot  # type: ignore[import-not-found]

from companion.adapters.agente_agy import AdaptadorAgy
from companion.adapters.agente_cli import AdaptadorTexto, ErrorAgente, ejecutar_cli
from companion.adapters.agente_codex import AdaptadorCodex
from companion.adapters.agente_gemini import AdaptadorGemini

ADAPTADORES: list[type[AdaptadorTexto]] = [
    AdaptadorCodex,
    AdaptadorGemini,
    AdaptadorAgy,
]
_PROMPT_EN_ARGV = {AdaptadorAgy}


@pytest.fixture(params=ADAPTADORES, ids=lambda c: c.harness)
def clase(request: pytest.FixtureRequest) -> type[AdaptadorTexto]:
    return request.param  # type: ignore[no-any-return]


def test_salida_valida_y_prompt_en_el_canal_correcto(
    clase: type[AdaptadorTexto],
) -> None:
    llamadas: list[tuple[list[str], str]] = []

    def falso(
        args: list[str], entrada: str, timeout_s: float, cancelar: object = None
    ) -> str:
        llamadas.append((args, entrada))
        # ANSI y texto alrededor: se limpian y se extrae el JSON.
        return f"\x1b[1mlisto\x1b[0m\n{_JSON}\n"

    r = clase(ejecutor=falso).analizar(_snapshot())
    assert r.error is None
    assert [p.recomendacion_id for p in r.propuestas] == ["sys-ff"]
    args, entrada = llamadas[0]
    assert args[0] == clase.harness
    if clase in _PROMPT_EN_ARGV:
        assert entrada == "" and "sys-ff" in args[-1]
    else:
        assert "sys-ff" in entrada


_SOLO_LECTURA = {
    "codex": ["--sandbox", "read-only"],
    "gemini": ["--approval-mode", "plan"],
    "agy": ["--mode", "plan"],
}


def test_args_reales_llevan_flags_de_solo_lectura(
    clase: type[AdaptadorTexto],
) -> None:
    llamadas: list[list[str]] = []

    def falso(
        args: list[str], entrada: str, timeout_s: float, cancelar: object = None
    ) -> str:
        llamadas.append(args)
        return _JSON

    clase(ejecutor=falso).analizar(_snapshot())
    flag, valor = _SOLO_LECTURA[clase.harness]
    args = llamadas[0]
    assert args[args.index(flag) + 1] == valor


def test_salida_sin_json_devuelve_error(clase: type[AdaptadorTexto]) -> None:
    r = clase(ejecutor=lambda a, e, t, c=None: "no hay json").analizar(_snapshot())
    assert r.propuestas == [] and r.error and r.error.startswith(clase.harness)


def test_timeout_devuelve_error(clase: type[AdaptadorTexto]) -> None:
    def agota(
        args: list[str], entrada: str, timeout_s: float, cancelar: object = None
    ) -> str:
        raise ErrorAgente("tiempo agotado (1s)")

    r = clase(ejecutor=agota).analizar(_snapshot())
    assert r.propuestas == [] and r.error == "tiempo agotado (1s)"


def test_binario_ausente_devuelve_error(
    clase: type[AdaptadorTexto], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("PATH", "/nonexistent")
    r = clase(ejecutor=ejecutar_cli).analizar(_snapshot())
    assert r.propuestas == [] and r.error and "no se encontró" in r.error


def test_propuesta_de_otro_snapshot_se_descarta(clase: type[AdaptadorTexto]) -> None:
    ajena = json.dumps(
        {
            "propuestas": [
                {
                    "recomendacion_id": "otra",
                    "accion": "renice",
                    "justificacion": "x",
                    "orden": 1,
                }
            ]
        }
    )
    r = clase(ejecutor=lambda a, e, t, c=None: ajena).analizar(_snapshot())
    assert r.propuestas == [] and r.error
