import inspect
import json
import subprocess
import sys

import pytest

from companion.adapters import agente_cli
from companion.adapters.agente_cli import AdaptadorClaude, ErrorAgente, ejecutar_cli
from companion.application.ports import AnalisisAgentePort
from companion.contract.report_v1 import ReportV1


def _snapshot() -> ReportV1:
    return ReportV1.model_validate(
        {
            "schema": "report@1",
            "generado_en": "2026-12-12T10:00:00+00:00",
            "machine_id": "11111111-1111-4111-8111-111111111111",
            "report_id": "22222222-2222-4222-8222-222222222222",
            "so": "linux",
            "cpu": None,
            "ram": None,
            "disco": None,
            "procesos": None,
            "recomendaciones": None,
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


def _stream(resultado: str) -> str:
    lineas = [
        {"type": "system", "subtype": "init"},
        {
            "type": "assistant",
            "message": {"content": [{"type": "text", "text": "pensando"}]},
        },
        {
            "type": "result",
            "subtype": "success",
            "is_error": False,
            "result": resultado,
        },
    ]
    return "\n".join(json.dumps(m) for m in lineas) + "\n"


_JSON = json.dumps(
    {
        "propuestas": [
            {
                "recomendacion_id": "sys-ff",
                "accion": "renice",
                "justificacion": "ok",
                "orden": 1,
            }
        ]
    }
)


def test_adaptador_parsea_stream_json_y_pasa_prompt_por_stdin() -> None:
    llamadas: list[tuple[list[str], str, float]] = []

    def falso(args: list[str], entrada: str, timeout_s: float) -> str:
        llamadas.append((args, entrada, timeout_s))
        return _stream(_JSON)

    r = AdaptadorClaude(ejecutor=falso).analizar(_snapshot())
    assert r.error is None
    assert [p.recomendacion_id for p in r.propuestas] == ["sys-ff"]
    args, entrada, _ = llamadas[0]
    assert args == ["claude", "-p", "--output-format", "stream-json", "--verbose"]
    assert "sys-ff" in entrada


def test_sin_mensaje_result_devuelve_error() -> None:
    salida = json.dumps({"type": "assistant"}) + "\n"
    r = AdaptadorClaude(ejecutor=lambda a, e, t: salida).analizar(_snapshot())
    assert r.propuestas == [] and r.error


def test_result_con_is_error_devuelve_error() -> None:
    salida = json.dumps({"type": "result", "is_error": True, "result": "boom"})
    r = AdaptadorClaude(ejecutor=lambda a, e, t: salida).analizar(_snapshot())
    assert r.propuestas == [] and r.error and "boom" in r.error


def test_salida_del_agente_invalida_devuelve_error() -> None:
    r = AdaptadorClaude(ejecutor=lambda a, e, t: _stream("no json")).analizar(
        _snapshot()
    )
    assert r.propuestas == [] and r.error


def test_error_del_ejecutor_se_devuelve_como_error() -> None:
    def falla(args: list[str], entrada: str, timeout_s: float) -> str:
        raise ErrorAgente("tiempo agotado (1s)")

    r = AdaptadorClaude(ejecutor=falla).analizar(_snapshot())
    assert r.propuestas == [] and r.error == "tiempo agotado (1s)"


def test_ejecutar_cli_timeout(monkeypatch: pytest.MonkeyPatch) -> None:
    def run(*a: object, **k: object) -> None:
        raise subprocess.TimeoutExpired(cmd="claude", timeout=1)

    monkeypatch.setattr(agente_cli.subprocess, "run", run)
    with pytest.raises(ErrorAgente, match="tiempo agotado"):
        ejecutar_cli(["claude"], "x", timeout_s=1)
    r = AdaptadorClaude(ejecutor=ejecutar_cli).analizar(_snapshot())
    assert r.propuestas == [] and r.error


def test_ejecutar_cli_sin_ejecutable(monkeypatch: pytest.MonkeyPatch) -> None:
    def run(*a: object, **k: object) -> None:
        raise FileNotFoundError("claude")

    monkeypatch.setattr(agente_cli.subprocess, "run", run)
    with pytest.raises(ErrorAgente, match="no se encontró"):
        ejecutar_cli(["claude"], "x")
    r = AdaptadorClaude(ejecutor=ejecutar_cli).analizar(_snapshot())
    assert r.propuestas == [] and r.error


def test_ejecutar_cli_returncode_trunca_stderr(monkeypatch: pytest.MonkeyPatch) -> None:
    capturado: dict[str, object] = {}

    def run(args: list[str], **k: object) -> subprocess.CompletedProcess[str]:
        capturado.update(k)
        return subprocess.CompletedProcess(args, 2, stdout="", stderr="e" * 1000)

    monkeypatch.setattr(agente_cli.subprocess, "run", run)
    with pytest.raises(ErrorAgente) as exc:
        ejecutar_cli(["claude"], "x")
    assert len(str(exc.value)) < 330
    assert capturado["shell"] is False
    assert capturado["input"] == "x"
    env = capturado["env"]
    assert isinstance(env, dict) and set(env) <= set(agente_cli._ENV_PERMITIDO)


def test_ejecutar_cli_real_devuelve_stdout() -> None:
    eco = [sys.executable, "-c", "import sys; sys.stdout.write(sys.stdin.read())"]
    assert ejecutar_cli(eco, "hola") == "hola"


def test_adaptador_satisface_el_puerto() -> None:
    assert hasattr(AdaptadorClaude, "analizar")
    esperado = inspect.signature(AnalisisAgentePort.analizar)
    real = inspect.signature(AdaptadorClaude.analizar)
    assert list(real.parameters) == list(esperado.parameters)
    assert real.return_annotation == esperado.return_annotation
