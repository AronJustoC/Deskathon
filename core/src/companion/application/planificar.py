"""Casos de uso para construir y aplicar planes de cuarentena."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from companion.application.errores import ErrorAplicacion
from companion.application.ports import (
    Candidato,
    DirectoryScannerPort,
    PathResolverPort,
    ProcessInspectorPort,
    QuarantinePort,
)
from companion.contract.api_v1 import (
    ApplySalida,
    CodigoError,
    ElementoPlan,
    PlanSalida,
    ResultadoApply,
)
from companion.contract.report_v1 import Consecuencias, ProcesoAbierto, Riesgo
from companion.domain.reglas import clasificar, es_protegida
from companion.domain.textos import riesgo


@dataclass(frozen=True)
class ElementoPlanGuardado:
    id: str
    ruta: str
    destino: str


@dataclass(frozen=True)
class PlanGuardado:
    plan_id: str
    elementos: tuple[ElementoPlanGuardado, ...]


def _home(home: str | None) -> str:
    return str(Path(home).expanduser() if home is not None else Path.home())


class ConstruirPlan:
    def __init__(
        self,
        ultimas_recomendaciones: dict[str, Candidato],
        escaner: DirectoryScannerPort,
        rutas: PathResolverPort,
        inspector: ProcessInspectorPort,
        cuarentena: QuarantinePort,
        planes_vigentes: dict[str, PlanGuardado],
        home: str | None = None,
        raices_permitidas: Sequence[str] = (),
    ) -> None:
        self._ultimas = ultimas_recomendaciones
        self._escaner = escaner
        self._rutas = rutas
        self._inspector = inspector
        self._cuarentena = cuarentena
        self._planes_vigentes = planes_vigentes
        self._home = _home(home)
        self._raices_permitidas = tuple(raices_permitidas)

    def ejecutar(self, ids: list[str]) -> PlanSalida:
        desconocidos = list(
            dict.fromkeys(rec_id for rec_id in ids if rec_id not in self._ultimas)
        )
        if desconocidos:
            raise ErrorAplicacion(
                CodigoError.PLAN_NO_ENCONTRADO,
                "Recomendaciones no encontradas en el último snapshot",
                {"ids_desconocidos": desconocidos},
            )
        if not ids:
            raise ErrorAplicacion(
                CodigoError.PLAN_NO_ENCONTRADO,
                "Debes seleccionar al menos una recomendación",
                {"ids_desconocidos": []},
            )

        seleccion = list(dict.fromkeys(ids))
        elementos_preparados: list[tuple[str, Candidato, str, int]] = []
        rutas_resueltas: list[str] = []
        for rec_id in seleccion:
            cand = self._ultimas[rec_id]
            ruta = self._rutas.resolver(cand.ruta)
            if self._protegida(ruta):
                raise ErrorAplicacion(
                    CodigoError.RUTA_PROTEGIDA,
                    f"Ruta protegida: {ruta}",
                    {"id": rec_id, "ruta": ruta},
                )
            tamano = self._escaner.medir(ruta)
            if tamano is None:
                raise ErrorAplicacion(
                    CodigoError.PLAN_NO_ENCONTRADO,
                    f"Elemento no disponible en disco: {ruta}",
                    {"id": rec_id},
                )
            elementos_preparados.append((rec_id, cand, ruta, tamano))
            rutas_resueltas.append(ruta)

        abiertos = self._inspector.abiertos(rutas_resueltas)
        plan_id = str(uuid4())
        elementos: list[ElementoPlan] = []
        guardados: list[ElementoPlanGuardado] = []
        for rec_id, cand, ruta, tamano in elementos_preparados:
            lectura = abiertos.get(ruta)
            procesos = lectura.procesos if lectura is not None else None
            consecuencias = None
            if procesos is not None:
                lista = [ProcesoAbierto(pid=p.pid, nombre=p.nombre) for p in procesos]
                consecuencias = Consecuencias(
                    procesos_abiertos=lista,
                    programas=lista,
                )
            nivel = riesgo(
                clasificar(cand.origen, cand.nombre),
                None if procesos is None else len(procesos),
            )
            destino = self._cuarentena.destino(plan_id, rec_id)
            elementos.append(
                ElementoPlan(
                    id=rec_id,
                    ruta=ruta,
                    tamano_bytes=tamano,
                    accion="mover_a_cuarentena",
                    destino=destino,
                    riesgo=Riesgo(nivel),
                    consecuencias=consecuencias,
                )
            )
            guardados.append(
                ElementoPlanGuardado(id=rec_id, ruta=ruta, destino=destino)
            )

        self._planes_vigentes[plan_id] = PlanGuardado(plan_id, tuple(guardados))
        return PlanSalida(plan_id=plan_id, elementos=elementos)

    def _protegida(self, ruta: str) -> bool:
        return es_protegida(
            ruta,
            home=self._home,
            raiz_cuarentena=self._cuarentena.raiz(),
            es_repo_git=self._rutas.es_repo_git(ruta),
            es_bd=self._rutas.es_bd(ruta),
            raices_permitidas=self._raices_permitidas,
        )


class AplicarPlan:
    def __init__(
        self,
        planes_vigentes: dict[str, PlanGuardado],
        rutas: PathResolverPort,
        cuarentena: QuarantinePort,
        home: str | None = None,
        raices_permitidas: Sequence[str] = (),
    ) -> None:
        self._planes_vigentes = planes_vigentes
        self._rutas = rutas
        self._cuarentena = cuarentena
        self._home = _home(home)
        self._raices_permitidas = tuple(raices_permitidas)

    def ejecutar(self, plan_id: str) -> ApplySalida:
        plan = self._planes_vigentes.pop(plan_id, None)
        if plan is None:
            raise ErrorAplicacion(
                CodigoError.PLAN_NO_ENCONTRADO,
                f"Plan no encontrado o ya aplicado: {plan_id}",
                {"plan_id": plan_id},
            )
        resultados: list[ResultadoApply] = []
        for elem in plan.elementos:
            ruta = self._rutas.resolver(elem.ruta)
            if self._protegida(ruta):
                resultados.append(
                    ResultadoApply(
                        id=elem.id,
                        estado="error",
                        id_cuarentena=None,
                        error=f"Ruta protegida: {ruta}",
                    )
                )
                continue
            try:
                entrada = self._cuarentena.mover(ruta, elem.destino)
                resultados.append(
                    ResultadoApply(
                        id=elem.id,
                        estado="ok",
                        id_cuarentena=entrada.id_cuarentena,
                        error=None,
                    )
                )
            except (ErrorAplicacion, OSError) as exc:
                resultados.append(
                    ResultadoApply(
                        id=elem.id,
                        estado="error",
                        id_cuarentena=None,
                        error=str(exc) or "Error al mover a cuarentena",
                    )
                )
        return ApplySalida(plan_id=plan_id, resultados=resultados)

    def _protegida(self, ruta: str) -> bool:
        return es_protegida(
            ruta,
            home=self._home,
            raiz_cuarentena=self._cuarentena.raiz(),
            es_repo_git=self._rutas.es_repo_git(ruta),
            es_bd=self._rutas.es_bd(ruta),
            raices_permitidas=self._raices_permitidas,
        )
