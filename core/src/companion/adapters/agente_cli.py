"""Adaptador del agente vía CLI (Claude Code en modo no interactivo)."""

from __future__ import annotations

import json
import os
import re
import subprocess
import threading
import time
from collections.abc import Callable

from companion.application.analizar_con_agente import (
    construir_prompt,
    ocultar_rutas,
    validar_salida,
)
from companion.application.ports import RespuestaAgente
from companion.contract.report_v1 import ReportV1

Ejecutor = Callable[[list[str], str, float, threading.Event | None], str]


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


_SONDEO_S = 0.2  # cada cuánto se revisa la cancelación


def ejecutar_cli(
    args: list[str],
    entrada: str,
    timeout_s: float = 30.0,
    cancelar: threading.Event | None = None,
) -> str:
    env = {k: os.environ[k] for k in _ENV_PERMITIDO if k in os.environ}
    if cancelar is not None and cancelar.is_set():
        raise ErrorAgente("cancelado")
    try:
        proc = subprocess.Popen(
            args,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            shell=False,
            env=env,
        )
    except FileNotFoundError as e:
        raise ErrorAgente(f"no se encontró el ejecutable '{args[0]}'") from e
    limite = time.monotonic() + timeout_s
    pendiente: str | None = entrada  # solo la primera llamada envía stdin
    while True:
        try:
            stdout, stderr = proc.communicate(pendiente, timeout=_SONDEO_S)
            break
        except subprocess.TimeoutExpired:
            pendiente = None
            motivo = None
            if cancelar is not None and cancelar.is_set():
                motivo = "cancelado"
            elif time.monotonic() >= limite:
                motivo = f"tiempo agotado ({timeout_s:g}s)"
            if motivo is not None:
                proc.kill()
                proc.communicate()
                raise ErrorAgente(motivo) from None
    if proc.returncode != 0:
        detalle = ocultar_rutas(stderr.strip()[:300])
        raise ErrorAgente(f"código {proc.returncode}: {detalle}")
    return stdout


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

    def consultar(self, prompt: str, cancelar: threading.Event | None = None) -> str:
        """Texto de la respuesta a un prompt libre; lanza ErrorAgente si falla."""
        args, entrada = self._comando(prompt)
        salida = self._ejecutor(args, entrada, self._timeout_s, cancelar)
        return _ANSI.sub("", salida)

    def analizar(
        self, snapshot: ReportV1, cancelar: threading.Event | None = None
    ) -> RespuestaAgente:
        try:
            salida = self.consultar(construir_prompt(snapshot), cancelar)
        except ErrorAgente as e:
            return RespuestaAgente(propuestas=[], error=str(e))
        return validar_salida(salida, snapshot, self.harness)


class AdaptadorClaude:
    harness = "claude"
    # `--verbose` es obligatorio con -p y stream-json (verificado con el CLI real).
    args = ("claude", "-p", "--output-format", "stream-json", "--verbose")

    def __init__(
        self, ejecutor: Ejecutor = ejecutar_cli, timeout_s: float = 300.0
    ) -> None:
        self._ejecutor = ejecutor
        self._timeout_s = timeout_s

    def consultar(self, prompt: str, cancelar: threading.Event | None = None) -> str:
        """Texto de la respuesta a un prompt libre; lanza ErrorAgente si falla."""
        salida = self._ejecutor(list(self.args), prompt, self._timeout_s, cancelar)
        return _texto_final(salida)

    def analizar(
        self, snapshot: ReportV1, cancelar: threading.Event | None = None
    ) -> RespuestaAgente:
        try:
            texto = self.consultar(construir_prompt(snapshot), cancelar)
        except ErrorAgente as e:
            return RespuestaAgente(propuestas=[], error=str(e))
        return validar_salida(texto, snapshot, self.harness)
