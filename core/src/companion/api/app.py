"""Capa HTTP: solo traduce HTTP a casos de uso. Sin lógica de negocio."""

from __future__ import annotations

import asyncio
import platform
from collections.abc import AsyncIterator, Sequence
from pathlib import Path
from typing import Annotated
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import Depends, FastAPI, Request
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.sse import EventSourceResponse, ServerSentEvent
from fastapi.staticfiles import StaticFiles

from companion.application.analizar_sistema import AnalizarSistema, analizar_en_vivo
from companion.application.cuarentena import ListarCuarentena, RestaurarElemento
from companion.application.errores import ErrorAplicacion
from companion.application.planificar import (
    AplicarPlan,
    ConstruirPlan,
    PlanGuardado,
)
from companion.application.ports import (
    Candidato,
    DirectoryScannerPort,
    PathResolverPort,
    ProcessInspectorPort,
    QuarantinePort,
    SensorPort,
)
from companion.contract.api_v1 import (
    ApplyEntrada,
    ApplySalida,
    CodigoError,
    DetalleError,
    ErrorBody,
    PlanEntrada,
    PlanSalida,
    QuarantineSalida,
    RestoreEntrada,
    RestoreSalida,
)
from companion.contract.report_v1 import ReportV1, So

_SO = {"Linux": So.LINUX, "Windows": So.WINDOWS, "Darwin": So.MACOS}
_ESTADOS_ERROR = {
    CodigoError.PLAN_NO_ENCONTRADO: 404,
    CodigoError.ELEMENTO_NO_ENCONTRADO: 404,
    CodigoError.RUTA_PROTEGIDA: 403,
    CodigoError.ACCESO_DENEGADO: 403,
    CodigoError.FUERA_DE_DISCO: 507,
    CodigoError.NO_IMPLEMENTADO: 501,
    CodigoError.ACCION_NO_CONFIRMADA: 400,
}


def _so_actual() -> So:
    so = _SO.get(platform.system())
    if so is None:
        raise ApiError(
            CodigoError.NO_IMPLEMENTADO,
            f"SO no soportado: {platform.system()}",
            501,
        )
    return so


class ApiError(Exception):
    def __init__(self, codigo: CodigoError, mensaje: str, status: int) -> None:
        self.codigo, self.mensaje, self.status = codigo, mensaje, status


def crear_app(
    sensor: SensorPort,
    machine_id: UUID,
    escaner: DirectoryScannerPort | None = None,
    rutas: PathResolverPort | None = None,
    inspector: ProcessInspectorPort | None = None,
    cuarentena: QuarantinePort | None = None,
    home: str | None = None,
    raices_permitidas: Sequence[str] = (),
    intervalo_stream: float = 2.0,
    dir_ui: Path | None = None,
    hosts_permitidos: frozenset[str] | None = None,
) -> FastAPI:
    app = FastAPI(title="Companion")
    ultimas_recomendaciones: dict[str, Candidato] = {}
    planes_vigentes: dict[str, PlanGuardado] = {}

    if hosts_permitidos is not None:

        @app.middleware("http")
        async def _acceso(request: Request, call_next):
            host = urlsplit(f"//{request.headers.get('host', '')}").hostname
            origin = request.headers.get("origin")
            permitido = host in hosts_permitidos and (
                request.method in {"GET", "HEAD"}
                or origin is None
                or urlsplit(origin).hostname in hosts_permitidos
            )
            if permitido:
                return await call_next(request)
            body = ErrorBody(
                error=DetalleError(
                    codigo=CodigoError.ACCESO_DENEGADO,
                    mensaje="Host u Origin no permitido",
                    detalle={},
                )
            )
            return JSONResponse(body.model_dump(mode="json", by_alias=True), 403)

    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        body = ErrorBody(
            error=DetalleError(codigo=exc.codigo, mensaje=exc.mensaje, detalle={})
        )
        return JSONResponse(body.model_dump(mode="json", by_alias=True), exc.status)

    @app.exception_handler(ErrorAplicacion)
    async def _error_aplicacion(_: Request, exc: ErrorAplicacion) -> JSONResponse:
        body = ErrorBody(
            error=DetalleError(
                codigo=exc.codigo, mensaje=exc.mensaje, detalle=exc.detalle
            )
        )
        return JSONResponse(
            body.model_dump(mode="json", by_alias=True),
            _ESTADOS_ERROR.get(exc.codigo, 500),
        )

    @app.exception_handler(RequestValidationError)
    async def _validacion(request: Request, exc: RequestValidationError):
        if request.url.path == "/api/v1/apply":
            errores = exc.errors()
            confirma_invalida = any(
                error.get("loc", ())[-1:] == ("confirmar",)
                and error.get("type") in {"missing", "literal_error"}
                for error in errores
            )
            if confirma_invalida:
                body = ErrorBody(
                    error=DetalleError(
                        codigo=CodigoError.ACCION_NO_CONFIRMADA,
                        mensaje="Debes confirmar la acción con confirmar=true",
                        detalle={},
                    )
                )
                return JSONResponse(
                    body.model_dump(mode="json", by_alias=True), status_code=400
                )
        return await request_validation_exception_handler(request, exc)

    @app.get("/api/v1/snapshot", response_model=ReportV1, response_model_by_alias=True)
    def snapshot(so: Annotated[So, Depends(_so_actual)]) -> ReportV1:
        return AnalizarSistema(
            sensor,
            escaner,
            rutas,
            inspector,
            cuarentena,
            home,
            ultimas_recomendaciones,
        ).ejecutar(machine_id, so)

    @app.get("/api/v1/stream", response_class=EventSourceResponse)
    async def stream(
        so: Annotated[So, Depends(_so_actual)],
    ) -> AsyncIterator[ServerSentEvent]:
        while True:
            r = await asyncio.to_thread(analizar_en_vivo, sensor, machine_id, so)
            yield ServerSentEvent(
                raw_data=r.model_dump_json(by_alias=True), event="snapshot"
            )
            await asyncio.sleep(intervalo_stream)

    @app.post("/api/v1/plan", response_model=PlanSalida)
    def plan(entrada: PlanEntrada) -> PlanSalida:
        if any(
            servicio is None for servicio in (escaner, rutas, inspector, cuarentena)
        ):
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de planificación no configurado",
                501,
            )
        return ConstruirPlan(
            ultimas_recomendaciones,
            escaner,
            rutas,
            inspector,
            cuarentena,
            planes_vigentes,
            home,
            raices_permitidas,
        ).ejecutar(entrada.recomendaciones)

    @app.post("/api/v1/apply", response_model=ApplySalida)
    def apply(entrada: ApplyEntrada) -> ApplySalida:
        if rutas is None or cuarentena is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de aplicación no configurado",
                501,
            )
        return AplicarPlan(
            planes_vigentes, rutas, cuarentena, home, raices_permitidas
        ).ejecutar(entrada.plan_id)

    @app.post("/api/v1/restore", response_model=RestoreSalida)
    def restore(entrada: RestoreEntrada) -> RestoreSalida:
        if cuarentena is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de cuarentena no configurado",
                501,
            )
        return RestaurarElemento(cuarentena).ejecutar(entrada.id_cuarentena)

    @app.get("/api/v1/quarantine", response_model=QuarantineSalida)
    def quarantine() -> QuarantineSalida:
        if cuarentena is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de cuarentena no configurado",
                501,
            )
        return ListarCuarentena(cuarentena).ejecutar()

    if dir_ui is not None and (dir_ui / "index.html").is_file():
        app.mount("/", StaticFiles(directory=dir_ui, html=True), name="ui")

    return app
