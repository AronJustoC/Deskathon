"""Adaptador del agente vía CLI (Claude Code en modo no interactivo)."""

from __future__ import annotations

import json
import os
import re
import subprocess
from collections.abc import Callable

from companion.application.analizar_con_agente import (
    construir_prompt,
    ocultar_rutas,
    validar_salida,
)
from companion.application.ports import RespuestaAgente
from companion.contract.report_v1 import ReportV1

Ejecutor = Callable[[list[str], str, float], str]


class ErrorAgente(Exception):
    """Fallo al ejecutar el CLI del agente; el mensaje es el motivo mostrable."""


# Solo lo necesario para ejecutar y autenticar los CLI; el resto del entorno no pasa.
_ENV_PERMITIDO = (
    "PATH",
    "HOME",
    "LANG",
    "XDG_CONFIG_HOME",
    "XDG_DATA_HOME",
    "CODEX_HOME",
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "OPENAI_API_KEY",
)


def ejecutar_cli(args: list[str], entrada: str, timeout_s: float = 30.0) -> str:
    env = {k: os.environ[k] for k in _ENV_PERMITIDO if k in os.environ}
    try:
        r = subprocess.run(
            args,
            input=entrada,
            capture_output=True,
            text=True,
            timeout=timeout_s,
            shell=False,
            check=False,
            env=env,
        )
    except subprocess.TimeoutExpired as e:
        raise ErrorAgente(f"tiempo agotado ({timeout_s:g}s)") from e
    except FileNotFoundError as e:
        raise ErrorAgente(f"no se encontró el ejecutable '{args[0]}'") from e
    if r.returncode != 0:
        detalle = ocultar_rutas(r.stderr.strip()[:300])
        raise ErrorAgente(f"código {r.returncode}: {detalle}")
    return r.stdout


def _texto_final(stdout: str) -> str:
    """`result` del último mensaje stream-json de tipo 'result'."""
    final: dict[str, object] | None = None
    for linea in stdout.splitlines():
        try:
            msg = json.loads(linea)
        except ValueError:
            continue
        if isinstance(msg, dict) and msg.get("type") == "result":
            final = msg
    if final is None:
        raise ErrorAgente("el CLI no devolvió mensaje 'result'")
    texto = final.get("result")
    if final.get("is_error") or not isinstance(texto, str):
        raise ErrorAgente(f"el agente reportó error: {str(texto)[:300]}")
    return texto


_ANSI = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]")


class AdaptadorTexto:
    """Base para CLIs cuyo modo no interactivo imprime la respuesta en texto plano."""

    harness: str
    args: tuple[str, ...]

    def __init__(
        self, ejecutor: Ejecutor = ejecutar_cli, timeout_s: float = 300.0
    ) -> None:
        self._ejecutor = ejecutor
        self._timeout_s = timeout_s

    def _comando(self, prompt: str) -> tuple[list[str], str]:
        """(argv, stdin). Por defecto el prompt viaja por stdin."""
        return list(self.args), prompt

    def analizar(self, snapshot: ReportV1) -> RespuestaAgente:
        args, entrada = self._comando(construir_prompt(snapshot))
        try:
            salida = self._ejecutor(args, entrada, self._timeout_s)
        except ErrorAgente as e:
            return RespuestaAgente(propuestas=[], error=str(e))
        return validar_salida(_ANSI.sub("", salida), snapshot, self.harness)


class AdaptadorClaude:
    harness = "claude"
    # `--verbose` es obligatorio con -p y stream-json (verificado con el CLI real).
    args = ("claude", "-p", "--output-format", "stream-json", "--verbose")

    def __init__(
        self, ejecutor: Ejecutor = ejecutar_cli, timeout_s: float = 300.0
    ) -> None:
        self._ejecutor = ejecutor
        self._timeout_s = timeout_s

    def analizar(self, snapshot: ReportV1) -> RespuestaAgente:
        try:
            salida = self._ejecutor(
                list(self.args), construir_prompt(snapshot), self._timeout_s
            )
            texto = _texto_final(salida)
        except ErrorAgente as e:
            return RespuestaAgente(propuestas=[], error=str(e))
        return validar_salida(texto, snapshot, self.harness)
