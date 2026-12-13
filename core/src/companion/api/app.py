"""Capa HTTP: solo traduce HTTP a casos de uso. Sin lógica de negocio."""

from __future__ import annotations

import asyncio
import platform
import shutil
import threading
import time
from collections.abc import AsyncIterator, Callable, Mapping, Sequence
from pathlib import Path
from typing import Annotated
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import Depends, FastAPI, Query, Request
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.sse import EventSourceResponse, ServerSentEvent
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from companion.application.analisis_jobs import AlmacenJobs
from companion.application.analizar_sistema import AnalizarSistema, analizar_en_vivo
from companion.application.cerrar_proceso import CerrarProceso
from companion.application.cuarentena import (
    EliminarElemento,
    ListarCuarentena,
    RestaurarElemento,
    VaciarCuarentena,
)
from companion.application.errores import ErrorAplicacion
from companion.application.harnesses import Fabrica, detectar
from companion.application.liberacion_analisis import (
    analizar_liberacion,
    candidatos_top,
)
from companion.application.planificar import (
    AplicarPlan,
    ConstruirPlan,
    PlanGuardado,
)
from companion.application.ports import (
    AuditPort,
    Candidato,
    DependentsPort,
    DirectoryScannerPort,
    OcupacionDiscoPort,
    PathResolverPort,
    ProcessCloserPort,
    ProcessInspectorPort,
    ProcessPriorityPort,
    QuarantinePort,
    SensorPort,
)
from companion.application.renice import ReniceLiberacion, ReniceProceso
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
from companion.contract.liberacion_v1 import (
    AnalisisLiberacionEntrada,
    AnalisisLiberacionV1,
    AuditoriaSalida,
    CerrarEntrada,
    CerrarSalida,
    JobLiberacionSalida,
    ReniceLiberacionEntrada,
    ReniceLiberacionSalida,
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
    "/api/v1/liberacion/cerrar": "confirmacion",
    "/api/v1/liberacion/renice": "confirmacion",
}
# Cuánto sirve un análisis de liberación para cerrar un proceso.
# ponytail: constante; ADR 0014 deja abierta la reutilización de análisis.
VIGENCIA_ANALISIS_S = 600.0


# Páginas de la UI (rutas reales, no hash): al recargar se sirve index.html.
_RUTAS_UI = frozenset({"estado", "analisis", "liberar"})


class _UiEstatica(StaticFiles):
    async def get_response(self, path: str, scope):
        if path.strip("/") in _RUTAS_UI:
            path = "index.html"
        return await super().get_response(path, scope)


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
    dependientes: DependentsPort | None = None,
    cierre: ProcessCloserPort | None = None,
    auditoria: AuditPort | None = None,
    reloj: Callable[[], float] = time.monotonic,
    almacen_jobs: AlmacenJobs | None = None,
    hosts_permitidos: frozenset[str] = frozenset({"127.0.0.1", "localhost"}),
    origenes_permitidos: frozenset[str] = frozenset(
        {"http://127.0.0.1:8765", "http://localhost:8765"}
    ),
) -> FastAPI:
    app = FastAPI(title="Penguin Ops")
    registro = registro or {}
    almacen_jobs = almacen_jobs or AlmacenJobs()
    almacen_liberacion = AlmacenJobs()
    # id del job -> (análisis listo, instante en que terminó); base de "análisis vigente".
    vigentes_liberacion: dict[str, tuple[AnalisisLiberacionV1, float]] = {}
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
        return ReniceProceso(ultimas_sistema, prioridad, auditoria).ejecutar(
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

    def _correr_liberacion(
        id_job: str,
        fabrica: Fabrica,
        entrada: AnalisisLiberacionEntrada,
        candidatos: list,
        dependientes: DependentsPort,
    ) -> None:
        try:
            agente = fabrica()
            if not hasattr(agente, "consultar"):
                almacen_liberacion.terminar(
                    id_job, "error", detalle=f"{entrada.harness}: sin consulta libre"
                )
                return
            respuesta = analizar_liberacion(
                agente,  # type: ignore[arg-type]
                candidatos,
                entrada.recurso,
                entrada.harness,
                dependientes,
                almacen_liberacion.evento_cancelacion(id_job),
            )
            if respuesta.analisis is None:
                almacen_liberacion.terminar(id_job, "error", detalle=respuesta.error)
                return
            almacen_liberacion.terminar(id_job, "listo", analisis=respuesta.analisis)
            job = almacen_liberacion.obtener(id_job)
            if job is not None and job.estado == "listo":  # no si lo cancelaron
                ahora = reloj()
                for i in [
                    i
                    for i, (_, t) in vigentes_liberacion.items()
                    if ahora - t > VIGENCIA_ANALISIS_S
                ]:
                    vigentes_liberacion.pop(i, None)
                vigentes_liberacion[id_job] = (respuesta.analisis, ahora)
        except Exception as e:  # noqa: BLE001 - un fallo del hilo no debe tumbar el servidor
            almacen_liberacion.terminar(
                id_job, "error", detalle=str(e) or type(e).__name__
            )

    @app.post("/api/v1/liberacion/analisis", status_code=202, response_model=JobCreado)
    def liberacion_analisis(entrada: AnalisisLiberacionEntrada) -> JobCreado:
        if entrada.consentimiento is not True:
            raise ApiError(
                CodigoError.ACCION_NO_CONFIRMADA,
                "Debes dar consentimiento con consentimiento=true",
                400,
            )
        if dependientes is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de liberación no configurado",
                501,
            )
        fabrica = registro.get(entrada.harness)
        if fabrica is None:
            raise ApiError(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                f"Harness desconocido: {entrada.harness}",
                404,
            )
        # ponytail: lee todos los procesos para ordenar por CPU; cachear si pesa
        candidatos = candidatos_top(sensor.procesos_top(1_000_000).top, entrada.recurso)
        id_job = almacen_liberacion.crear()
        if id_job is None:
            raise ApiError(
                CodigoError.LIMITE_ALCANZADO,
                "Ya hay análisis en curso; espera o cancela uno",
                429,
            )
        threading.Thread(
            target=_correr_liberacion,
            args=(id_job, fabrica, entrada, candidatos, dependientes),
            daemon=True,
        ).start()
        return JobCreado(id=id_job, estado="pendiente")

    @app.get(
        "/api/v1/liberacion/analisis/{id_job}",
        response_model=JobLiberacionSalida,
        response_model_by_alias=True,
    )
    def liberacion_analisis_estado(id_job: str) -> JobLiberacionSalida:
        job = almacen_liberacion.obtener(id_job)
        if job is None:
            raise ApiError(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                f"Análisis desconocido: {id_job}",
                404,
            )
        return JobLiberacionSalida(
            id=job.id,
            estado=job.estado,
            analisis=job.analisis
            if isinstance(job.analisis, AnalisisLiberacionV1)
            else None,
            detalle=job.detalle,
        )

    def _proceso_vigente(id_analisis: str, pid: int):
        """(recurso, proceso) del análisis vigente; 409 si ya no vale."""
        vigente = vigentes_liberacion.get(id_analisis)
        proceso = None
        if vigente is not None and reloj() - vigente[1] <= VIGENCIA_ANALISIS_S:
            proceso = next((p for p in vigente[0].procesos if p.pid == pid), None)
        if vigente is None or proceso is None:
            # 409 con el código existente: la información en que se basa ya no es válida.
            raise ApiError(
                CodigoError.PROCESO_CAMBIADO,
                "No hay un análisis vigente de ese proceso; analiza de nuevo",
                409,
            )
        return vigente[0].recurso, proceso

    @app.post("/api/v1/liberacion/cerrar", response_model=CerrarSalida)
    def liberacion_cerrar(entrada: CerrarEntrada) -> CerrarSalida:
        if cierre is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de cierre no configurado",
                501,
            )
        recurso, proceso = _proceso_vigente(entrada.id_analisis, entrada.pid)
        return CerrarProceso(cierre, auditoria).ejecutar(recurso, proceso)

    @app.post("/api/v1/liberacion/renice", response_model=ReniceLiberacionSalida)
    def liberacion_renice(entrada: ReniceLiberacionEntrada) -> ReniceLiberacionSalida:
        if prioridad is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de prioridad no configurado",
                501,
            )
        recurso, proceso = _proceso_vigente(entrada.id_analisis, entrada.pid)
        return ReniceLiberacion(prioridad, auditoria).ejecutar(recurso, proceso)

    @app.get("/api/v1/liberacion/auditoria", response_model=AuditoriaSalida)
    def liberacion_auditoria(
        limite: Annotated[int, Query(ge=1, le=200)] = 50,
    ) -> AuditoriaSalida:
        if auditoria is None:
            raise ApiError(
                CodigoError.NO_IMPLEMENTADO,
                "Servicio de auditoría no configurado",
                501,
            )
        return AuditoriaSalida(entradas=auditoria.ultimas(limite))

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
        app.mount("/", _UiEstatica(directory=dir_ui, html=True), name="ui")

    return app
