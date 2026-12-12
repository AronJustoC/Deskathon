"""Capa HTTP: solo traduce HTTP a casos de uso. Sin lógica de negocio."""

from __future__ import annotations

import asyncio
import platform
import shutil
import threading
from collections.abc import AsyncIterator, Callable, Mapping, Sequence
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
from pydantic import BaseModel

from companion.application.analisis_jobs import AlmacenJobs
from companion.application.analizar_sistema import AnalizarSistema, analizar_en_vivo
from companion.application.cuarentena import (
    EliminarElemento,
    ListarCuarentena,
    RestaurarElemento,
    VaciarCuarentena,
)
from companion.application.errores import ErrorAplicacion
from companion.application.harnesses import Fabrica, detectar
from companion.application.planificar import (
    AplicarPlan,
    ConstruirPlan,
    PlanGuardado,
)
from companion.application.ports import (
    Candidato,
    DirectoryScannerPort,
    OcupacionDiscoPort,
    PathResolverPort,
    ProcessInspectorPort,
    ProcessPriorityPort,
    QuarantinePort,
    SensorPort,
)
from companion.application.renice import ReniceProceso
from companion.contract.analisis_v1 import AnalisisV1
from companion.contract.api_v1 import (
    ApplyEntrada,
    ApplySalida,
    CodigoError,
    DetalleError,
    EliminarSalida,
    ErrorBody,
    JobCreado,
    JobSalida,
    PlanEntrada,
    PlanSalida,
    QuarantineSalida,
    ReniceEntrada,
    ReniceSalida,
    RestoreEntrada,
    RestoreSalida,
    VaciarEntrada,
    VaciarSalida,
)
from companion.contract.report_v1 import RecomendacionSistema, ReportV1, So

_SO = {"Linux": So.LINUX, "Windows": So.WINDOWS, "Darwin": So.MACOS}
_ESTADOS_ERROR = {
    CodigoError.PLAN_NO_ENCONTRADO: 404,
    CodigoError.ELEMENTO_NO_ENCONTRADO: 404,
    CodigoError.RUTA_PROTEGIDA: 403,
    CodigoError.ACCESO_DENEGADO: 403,
    CodigoError.FUERA_DE_DISCO: 507,
    CodigoError.NO_IMPLEMENTADO: 501,
    CodigoError.ACCION_NO_CONFIRMADA: 400,
    CodigoError.PROCESO_NO_ENCONTRADO: 404,
    CodigoError.PROCESO_CAMBIADO: 409,
    CodigoError.LIMITE_ALCANZADO: 429,
}
# Ruta de cuerpo con confirmación -> nombre del campo que debe ser true.
_CAMPO_CONFIRMACION = {
    "/api/v1/apply": "confirmar",
    "/api/v1/renice": "confirmacion",
    "/api/v1/quarantine": "confirmar",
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


class HarnessSalida(BaseModel):
    nombre: str
    disponible: bool


class AnalisisEntrada(BaseModel):
    harness: str
    # Sin tipo estricto: cualquier valor distinto de true (ausente, "true", 1) da 400, no 422.
    consentimiento: object = None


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
    ocupacion: OcupacionDiscoPort | None = None,
    home: str | None = None,
    raices_permitidas: Sequence[str] = (),
    intervalo_stream: float = 2.0,
    dir_ui: Path | None = None,
    prioridad: ProcessPriorityPort | None = None,
    registro: Mapping[str, Fabrica] | None = None,
    which: Callable[[str], str | None] = shutil.which,
    almacen_jobs: AlmacenJobs | None = None,
    hosts_permitidos: frozenset[str] = frozenset({"127.0.0.1", "localhost"}),
    origenes_permitidos: frozenset[str] = frozenset(
        {"http://127.0.0.1:8765", "http://localhost:8765"}
    ),
) -> FastAPI:
    app = FastAPI(title="Penguin Ops")
    registro = registro or {}
    almacen_jobs = almacen_jobs or AlmacenJobs()
    ultimas_recomendaciones: dict[str, Candidato] = {}
    ultimas_sistema: dict[str, RecomendacionSistema] = {}
    planes_vigentes: dict[str, PlanGuardado] = {}
    # Una instancia para todos los snapshots: comparte con renice las recomendaciones vigentes.
    analizador = AnalizarSistema(
        sensor,
        escaner,
        rutas,
        inspector,
        cuarentena,
        home,
        ultimas_recomendaciones,
        ultimas_sistema=ultimas_sistema,
        ocupacion=ocupacion,
    )

    origenes = frozenset(o.lower() for o in origenes_permitidos)

    @app.middleware("http")
    async def _acceso(request: Request, call_next):
        host = urlsplit(f"//{request.headers.get('host', '')}").hostname
        origin = request.headers.get("origin")
        permitido = host in hosts_permitidos and (
            origin is None or origin.lower() in origenes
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
        campo = _CAMPO_CONFIRMACION.get(request.url.path)
        if campo is not None:
            errores = exc.errors()
            confirma_invalida = any(
                (
                    error.get("loc", ())[-1:] == (campo,)
                    and error.get("type") in {"missing", "literal_error"}
                )
                # sin cuerpo tampoco hay confirmación
                or (
                    error.get("loc", ()) == ("body",) and error.get("type") == "missing"
                )
                for error in errores
            )
            if confirma_invalida:
                body = ErrorBody(
                    error=DetalleError(
                        codigo=CodigoError.ACCION_NO_CONFIRMADA,
                        mensaje=f"Debes confirmar la acción con {campo}=true",
                        detalle={},
                    )
                )
                return JSONResponse(
                    body.model_dump(mode="json", by_alias=True), status_code=400
                )
        return await request_validation_exception_handler(request, exc)

    @app.get("/api/v1/snapshot", response_model=ReportV1, response_model_by_alias=True)
    def snapshot(so: Annotated[So, Depends(_so_actual)]) -> ReportV1:
        return analizador.ejecutar(machine_id, so)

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

    @app.post("/api/v1/renice", response_model=ReniceSalida)
    def renice(entrada: ReniceEntrada) -> ReniceSalida:
        if prioridad is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de prioridad no configurado",
                501,
            )
        return ReniceProceso(ultimas_sistema, prioridad).ejecutar(
            entrada.id_recomendacion
        )

    @app.get("/api/v1/harnesses", response_model=list[HarnessSalida])
    def harnesses() -> list[HarnessSalida]:
        disponibles = set(detectar(which, registro))
        return [HarnessSalida(nombre=n, disponible=n in disponibles) for n in registro]

    def _correr_analisis(
        id_job: str, fabrica: Fabrica, harness: str, snapshot: ReportV1
    ) -> None:
        try:
            respuesta = fabrica().analizar(
                snapshot, almacen_jobs.evento_cancelacion(id_job)
            )
            if respuesta.error:
                almacen_jobs.terminar(id_job, "error", detalle=respuesta.error)
                return
            resultado = AnalisisV1(
                schema="analisis@1", harness=harness, propuestas=respuesta.propuestas
            )
            almacen_jobs.terminar(id_job, "listo", analisis=resultado)
        except Exception as e:  # noqa: BLE001 - un fallo del hilo no debe tumbar el servidor
            almacen_jobs.terminar(id_job, "error", detalle=str(e) or type(e).__name__)

    @app.post("/api/v1/analisis", status_code=202, response_model=JobCreado)
    def analisis(
        entrada: AnalisisEntrada, so: Annotated[So, Depends(_so_actual)]
    ) -> JobCreado:
        if entrada.consentimiento is not True:
            raise ApiError(
                CodigoError.ACCION_NO_CONFIRMADA,
                "Debes dar consentimiento con consentimiento=true",
                400,
            )
        fabrica = registro.get(entrada.harness)
        if fabrica is None:
            raise ApiError(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                f"Harness desconocido: {entrada.harness}",
                404,
            )
        snapshot = analizador.ejecutar(machine_id, so)
        id_job = almacen_jobs.crear()
        if id_job is None:
            raise ApiError(
                CodigoError.LIMITE_ALCANZADO,
                "Ya hay análisis en curso; espera o cancela uno",
                429,
            )
        threading.Thread(
            target=_correr_analisis,
            args=(id_job, fabrica, entrada.harness, snapshot),
            daemon=True,
        ).start()
        return JobCreado(id=id_job, estado="pendiente")

    @app.get(
        "/api/v1/analisis/{id_job}",
        response_model=JobSalida,
        response_model_by_alias=True,
    )
    def analisis_estado(id_job: str) -> JobSalida:
        job = almacen_jobs.obtener(id_job)
        if job is None:
            raise ApiError(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                f"Análisis desconocido: {id_job}",
                404,
            )
        return JobSalida(
            id=job.id, estado=job.estado, analisis=job.analisis, detalle=job.detalle
        )

    @app.delete(
        "/api/v1/analisis/{id_job}",
        response_model=JobSalida,
        response_model_by_alias=True,
    )
    def analisis_cancelar(id_job: str) -> JobSalida:
        job = almacen_jobs.cancelar(id_job)
        if job is None:
            raise ApiError(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                f"Análisis desconocido: {id_job}",
                404,
            )
        return JobSalida(
            id=job.id, estado=job.estado, analisis=job.analisis, detalle=job.detalle
        )

    @app.get("/api/v1/quarantine", response_model=QuarantineSalida)
    def quarantine() -> QuarantineSalida:
        if cuarentena is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de cuarentena no configurado",
                501,
            )
        return ListarCuarentena(cuarentena).ejecutar()

    @app.delete("/api/v1/quarantine/{id_cuarentena}", response_model=EliminarSalida)
    def eliminar_cuarentena(id_cuarentena: str) -> EliminarSalida:
        if cuarentena is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de cuarentena no configurado",
                501,
            )
        return EliminarElemento(cuarentena).ejecutar(id_cuarentena)

    @app.delete("/api/v1/quarantine", response_model=VaciarSalida)
    def vaciar_cuarentena(entrada: VaciarEntrada) -> VaciarSalida:
        if cuarentena is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de cuarentena no configurado",
                501,
            )
        return VaciarCuarentena(cuarentena).ejecutar()

    if dir_ui is not None and (dir_ui / "index.html").is_file():
        app.mount("/", StaticFiles(directory=dir_ui, html=True), name="ui")

    return app
