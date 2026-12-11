"""Capa HTTP: solo traduce HTTP a casos de uso. Sin lógica de negocio."""

from __future__ import annotations

import platform
from uuid import UUID

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from companion.application.analizar_sistema import AnalizarSistema
from companion.application.ports import SensorPort
from companion.contract.api_v1 import CodigoError, DetalleError, ErrorBody
from companion.contract.report_v1 import ReportV1, So

_SO = {"Linux": So.LINUX, "Windows": So.WINDOWS, "Darwin": So.MACOS}


class ApiError(Exception):
    def __init__(self, codigo: CodigoError, mensaje: str, status: int) -> None:
        self.codigo, self.mensaje, self.status = codigo, mensaje, status


def crear_app(sensor: SensorPort, machine_id: UUID) -> FastAPI:
    app = FastAPI(title="Companion")

    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        body = ErrorBody(
            error=DetalleError(codigo=exc.codigo, mensaje=exc.mensaje, detalle={})
        )
        return JSONResponse(body.model_dump(mode="json", by_alias=True), exc.status)

    @app.get("/api/v1/snapshot", response_model=ReportV1, response_model_by_alias=True)
    def snapshot() -> ReportV1:
        so = _SO.get(platform.system())
        if so is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                f"SO no soportado: {platform.system()}",
                501,
            )
        return AnalizarSistema(sensor).ejecutar(machine_id, so)

    return app
