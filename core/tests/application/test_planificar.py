from datetime import UTC, datetime

import pytest

from companion.application.errores import ErrorAplicacion
from companion.application.planificar import (
    AplicarPlan,
    ConstruirPlan,
    ElementoPlanGuardado,
    PlanGuardado,
)
from companion.application.ports import (
    Candidato,
    EntradaCuarentena,
    LecturaConsecuencias,
)
from companion.contract.api_v1 import CodigoError


class EscanerFalso:
    def medir(self, ruta: str) -> int | None:
        return 123


class RutasFalsas:
    def __init__(self, protegidas: set[str] | None = None) -> None:
        self.protegidas = protegidas or set()

    def resolver(self, ruta: str) -> str:
        return ruta

    def es_repo_git(self, ruta_resuelta: str) -> bool:
        return ruta_resuelta in self.protegidas

    def es_bd(self, ruta_resuelta: str) -> bool:
        return False


class InspectorFalso:
    def abiertos(self, rutas: list[str]) -> dict[str, LecturaConsecuencias]:
        return {ruta: LecturaConsecuencias(procesos=[]) for ruta in rutas}


class CuarentenaFalsa:
    def __init__(self, falla_en: str | None = None) -> None:
        self.falla_en = falla_en
        self.movidos: list[str] = []

    def raiz(self) -> str:
        return "/tmp/quarantine"

    def destino(self, plan_id: str, rec_id: str) -> str:
        return f"/tmp/quarantine/{plan_id}/{rec_id}"

    def mover(self, origen: str, destino: str) -> EntradaCuarentena:
        self.movidos.append(origen)
        if origen == self.falla_en:
            raise OSError("falló el movimiento")
        return EntradaCuarentena(
            id_cuarentena=f"q-{len(self.movidos)}",
            ruta_original=origen,
            tamano_bytes=123,
            movido_en=datetime.now(UTC),
        )

    def restaurar(self, id_cuarentena: str) -> str:
        raise NotImplementedError

    def listar(self) -> list[EntradaCuarentena]:
        return []


def _candidato(ruta: str) -> Candidato:
    return Candidato(
        ruta=ruta,
        tamano_bytes=100,
        es_dir=False,
        origen="descargas",
        nombre=ruta.rsplit("/", 1)[-1],
    )


def _construir(
    candidatos: dict[str, Candidato],
    cuarentena: CuarentenaFalsa,
    planes: dict[str, PlanGuardado],
    rutas: RutasFalsas | None = None,
) -> ConstruirPlan:
    return ConstruirPlan(
        candidatos,
        EscanerFalso(),
        rutas or RutasFalsas(),
        InspectorFalso(),
        cuarentena,
        planes,
        home="/home/test",
        raices_permitidas=("/tmp/files",),
    )


def test_construir_plan_devuelve_plan_y_nunca_mueve() -> None:
    cuarentena = CuarentenaFalsa()
    planes: dict[str, PlanGuardado] = {}

    salida = _construir(
        {"r1": _candidato("/tmp/files/a.zip")}, cuarentena, planes
    ).ejecutar(["r1"])

    assert salida.plan_id in planes
    assert salida.elementos[0].id == "r1"
    assert salida.elementos[0].ruta == "/tmp/files/a.zip"
    assert salida.elementos[0].tamano_bytes == 123
    assert cuarentena.movidos == []


def test_id_desconocido_se_rechaza_con_detalle() -> None:
    with pytest.raises(ErrorAplicacion) as exc:
        _construir({}, CuarentenaFalsa(), {}).ejecutar(["ausente"])

    assert exc.value.codigo == CodigoError.PLAN_NO_ENCONTRADO
    assert exc.value.detalle["ids_desconocidos"] == ["ausente"]


def test_elemento_protegido_no_se_guarda_en_un_plan() -> None:
    planes: dict[str, PlanGuardado] = {}
    construir = _construir(
        {"r1": _candidato("/tmp/files/a.zip")},
        CuarentenaFalsa(),
        planes,
        RutasFalsas({"/tmp/files/a.zip"}),
    )

    with pytest.raises(ErrorAplicacion) as exc:
        construir.ejecutar(["r1"])

    assert exc.value.codigo == CodigoError.RUTA_PROTEGIDA
    assert planes == {}


def test_aplicar_plan_inexistente_se_rechaza() -> None:
    with pytest.raises(ErrorAplicacion) as exc:
        AplicarPlan({}, RutasFalsas(), CuarentenaFalsa(), home="/home/test").ejecutar(
            "desconocido"
        )

    assert exc.value.codigo == CodigoError.PLAN_NO_ENCONTRADO


def test_aplicar_plan_continua_si_un_movimiento_falla() -> None:
    plan = PlanGuardado(
        "p1",
        (
            ElementoPlanGuardado("r1", "/tmp/files/a.zip", "/tmp/q/a"),
            ElementoPlanGuardado("r2", "/tmp/files/b.zip", "/tmp/q/b"),
        ),
    )
    cuarentena = CuarentenaFalsa(falla_en="/tmp/files/b.zip")

    salida = AplicarPlan(
        {"p1": plan},
        RutasFalsas(),
        cuarentena,
        home="/home/test",
        raices_permitidas=("/tmp/files",),
    ).ejecutar("p1")

    assert [r.estado for r in salida.resultados] == ["ok", "error"]
    assert salida.resultados[0].id_cuarentena
    assert salida.resultados[1].error
    assert cuarentena.movidos == ["/tmp/files/a.zip", "/tmp/files/b.zip"]


def test_aplicar_plan_es_de_un_solo_uso() -> None:
    planes = {
        "p1": PlanGuardado(
            "p1", (ElementoPlanGuardado("r1", "/tmp/files/a", "/tmp/q/a"),)
        )
    }
    aplicar = AplicarPlan(
        planes,
        RutasFalsas(),
        CuarentenaFalsa(),
        home="/home/test",
        raices_permitidas=("/tmp/files",),
    )

    aplicar.ejecutar("p1")
    with pytest.raises(ErrorAplicacion) as exc:
        aplicar.ejecutar("p1")

    assert exc.value.codigo == CodigoError.PLAN_NO_ENCONTRADO
