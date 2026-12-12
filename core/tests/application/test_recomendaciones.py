"""Tests de recomendaciones y cuarentena en AnalizarSistema con puertos falsos."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import UTC, datetime
from uuid import UUID

from companion.application.analizar_sistema import AnalizarSistema
from companion.application.ports import (
    Candidato,
    EntradaCuarentena,
    LecturaCandidatos,
    LecturaConsecuencias,
    LecturaCpu,
    LecturaDisco,
    LecturaProceso,
    LecturaProcesos,
    LecturaRam,
    ProcesoAbiertoInfo,
)
from companion.contract.report_v1 import ReportV1, Riesgo, So, Tipo

MAQUINA = UUID("3f2b8c1e-7a4d-4e0b-9d55-1c2a6b7e8f90")
HOME = "/home/usuario"
RAIZ_CUARENTENA = "/home/usuario/.local/share/companion/cuarentena"
RAICES_ESCANEADAS = ("/home/usuario/.cache", "/home/usuario/Downloads")
MIB = 1024 * 1024


@dataclass
class SensorFalso:
    def procesos_detalle(self):
        return []

    def swap(self):
        return None

    def psi(self):
        return None

    def zram(self):
        return []

    def cpu(self) -> LecturaCpu:
        return LecturaCpu(porcentaje=15.0, nucleos=4)

    def ram(self) -> LecturaRam:
        return LecturaRam(usado_bytes=4_000, total_bytes=16_000)

    def disco(self) -> LecturaDisco:
        return LecturaDisco(libre_bytes=100_000, total_bytes=500_000, punto_montaje="/")

    def procesos_top(self, n: int) -> LecturaProcesos:
        return LecturaProcesos(
            total=1,
            top=[
                LecturaProceso(
                    pid=101,
                    nombre="python",
                    cpu_porcentaje=2.0,
                    memoria_bytes=2048,
                    create_time=datetime(2026, 12, 11, 9, 0, tzinfo=UTC),
                )
            ],
        )


@dataclass
class EscanerFalso:
    lectura: LecturaCandidatos

    def candidatos(self, timeout_s: float = 5.0) -> LecturaCandidatos:
        return self.lectura

    def medir(self, ruta: str) -> int | None:
        return None


@dataclass
class RutasFalsas:
    repos_git: set[str] = field(default_factory=set)
    bds: set[str] = field(default_factory=set)
    mapeo: dict[str, str] = field(default_factory=dict)

    def resolver(self, ruta: str) -> str:
        return self.mapeo.get(ruta, ruta)

    def es_repo_git(self, ruta_resuelta: str) -> bool:
        return ruta_resuelta in self.repos_git

    def es_bd(self, ruta_resuelta: str) -> bool:
        return ruta_resuelta in self.bds


@dataclass
class InspectorFalso:
    respuestas: dict[str, LecturaConsecuencias] = field(default_factory=dict)
    rutas_consultadas: list[list[str]] = field(default_factory=list)

    def abiertos(self, rutas: list[str]) -> dict[str, LecturaConsecuencias]:
        self.rutas_consultadas.append(list(rutas))
        return {
            ruta: self.respuestas.get(ruta, LecturaConsecuencias(procesos=[]))
            for ruta in rutas
        }


@dataclass
class CuarentenaFalsa:
    entradas: list[EntradaCuarentena] = field(default_factory=list)
    raiz_path: str = RAIZ_CUARENTENA

    def raiz(self) -> str:
        return self.raiz_path

    def destino(self, plan_id: str, rec_id: str) -> str:
        return f"{self.raiz_path}/{plan_id}/{rec_id}"

    def mover(self, origen: str, destino: str) -> EntradaCuarentena:
        raise NotImplementedError

    def restaurar(self, id_cuarentena: str) -> str:
        raise NotImplementedError

    def listar(self) -> list[EntradaCuarentena]:
        return list(self.entradas)


def _candidato(
    ruta: str,
    tamano_mb: int,
    origen: str = "cache",
    nombre: str | None = None,
    es_dir: bool = True,
) -> Candidato:
    return Candidato(
        ruta=ruta,
        tamano_bytes=tamano_mb * MIB,
        es_dir=es_dir,
        origen=origen,  # type: ignore[arg-type]
        nombre=nombre or ruta.rsplit("/", 1)[-1],
    )


def test_umbral_600_mb_entra_y_50_mb_se_omite() -> None:
    cand_grande = _candidato("/home/usuario/.cache/pip", 600, origen="cache")
    cand_chico = _candidato("/home/usuario/.cache/npm", 50, origen="cache")
    escaner = EscanerFalso(
        LecturaCandidatos(
            candidatos=[cand_grande, cand_chico],
            raices_escaneadas=RAICES_ESCANEADAS,
        )
    )

    informe = AnalizarSistema(
        SensorFalso(),
        escaner=escaner,
        rutas=RutasFalsas(),
        inspector=InspectorFalso(),
        cuarentena=CuarentenaFalsa(),
        home=HOME,
    ).ejecutar(MAQUINA, So.LINUX)

    assert informe.recomendaciones is not None
    assert len(informe.recomendaciones) == 1
    rec = informe.recomendaciones[0]
    assert rec.ruta == "/home/usuario/.cache/pip"
    assert rec.tipo == Tipo.CACHE
    assert rec.tamano_bytes == 600 * MIB
    assert rec.riesgo == Riesgo.BAJO


def _recomendar(cand: Candidato):
    return (
        AnalizarSistema(
            SensorFalso(),
            escaner=EscanerFalso(
                LecturaCandidatos(
                    candidatos=[cand], raices_escaneadas=RAICES_ESCANEADAS
                )
            ),
            rutas=RutasFalsas(),
            inspector=InspectorFalso(),
            cuarentena=CuarentenaFalsa(),
            home=HOME,
        )
        .ejecutar(MAQUINA, So.LINUX)
        .recomendaciones
    )


def test_cache_150mb_entra() -> None:
    recs = _recomendar(_candidato("/home/usuario/.cache/yarn", 150, origen="cache"))
    assert recs is not None
    assert [r.ruta for r in recs] == ["/home/usuario/.cache/yarn"]


def test_descarga_150mb_no_entra() -> None:
    recs = _recomendar(
        _candidato("/home/usuario/Descargas/x.iso", 150, origen="descargas")
    )
    assert not recs


def test_candidatos_protegidos_no_salen_en_recomendaciones() -> None:
    ssh_cand = _candidato(f"{HOME}/.ssh/clave", 700, origen="descargas")
    git_cand = _candidato(f"{HOME}/Downloads/mi-repo", 700, origen="descargas")
    fuera_cand = _candidato("/tmp/otro/archivo.iso", 700, origen="descargas")
    valido_cand = _candidato(
        f"{HOME}/Downloads/ubuntu.iso", 700, origen="descargas", es_dir=False
    )

    escaner = EscanerFalso(
        LecturaCandidatos(
            candidatos=[ssh_cand, git_cand, fuera_cand, valido_cand],
            raices_escaneadas=RAICES_ESCANEADAS,
        )
    )
    rutas = RutasFalsas(repos_git={f"{HOME}/Downloads/mi-repo"})

    informe = AnalizarSistema(
        SensorFalso(),
        escaner=escaner,
        rutas=rutas,
        inspector=InspectorFalso(),
        cuarentena=CuarentenaFalsa(),
        home=HOME,
    ).ejecutar(MAQUINA, So.LINUX)

    assert informe.recomendaciones is not None
    assert [r.ruta for r in informe.recomendaciones] == [f"{HOME}/Downloads/ubuntu.iso"]
    assert informe.recomendaciones[0].tipo == Tipo.INSTALADOR


def test_consecuencias_acceso_denegado_sube_riesgo_y_registra_no_disponible() -> None:
    ruta = f"{HOME}/.cache/docker"
    escaner = EscanerFalso(
        LecturaCandidatos(
            candidatos=[_candidato(ruta, 600, origen="cache")],
            raices_escaneadas=RAICES_ESCANEADAS,
        )
    )
    inspector = InspectorFalso(
        respuestas={ruta: LecturaConsecuencias(procesos=None, razon="acceso_denegado")}
    )

    informe = AnalizarSistema(
        SensorFalso(),
        escaner=escaner,
        rutas=RutasFalsas(),
        inspector=inspector,
        cuarentena=CuarentenaFalsa(),
        home=HOME,
    ).ejecutar(MAQUINA, So.LINUX)

    assert informe.recomendaciones is not None
    assert len(informe.recomendaciones) == 1
    rec = informe.recomendaciones[0]
    assert rec.consecuencias is None
    assert rec.riesgo in (Riesgo.MEDIO, Riesgo.ALTO)
    assert (
        informe.no_disponible[f"recomendaciones[{rec.id}].consecuencias"]
        == "acceso_denegado"
    )


def test_escaneo_incompleto_conserva_parciales_y_marca_no_disponible() -> None:
    ruta = f"{HOME}/.cache/pip"
    escaner = EscanerFalso(
        LecturaCandidatos(
            candidatos=[_candidato(ruta, 600, origen="cache")],
            raices_escaneadas=RAICES_ESCANEADAS,
            incompleto=True,
            razon="escaneo_incompleto",
        )
    )

    informe = AnalizarSistema(
        SensorFalso(),
        escaner=escaner,
        rutas=RutasFalsas(),
        inspector=InspectorFalso(),
        cuarentena=CuarentenaFalsa(),
        home=HOME,
    ).ejecutar(MAQUINA, So.LINUX)

    assert informe.recomendaciones is not None
    assert len(informe.recomendaciones) == 1
    assert informe.no_disponible["recomendaciones"] == "escaneo_incompleto"


def test_cuarentena_suma_bytes_y_cuenta_elementos() -> None:
    ahora = datetime(2026, 12, 11, 10, 0, tzinfo=UTC)
    cuarentena = CuarentenaFalsa(
        entradas=[
            EntradaCuarentena(
                id_cuarentena="q1",
                ruta_original=f"{HOME}/Downloads/a.iso",
                tamano_bytes=300 * MIB,
                movido_en=ahora,
            ),
            EntradaCuarentena(
                id_cuarentena="q2",
                ruta_original=f"{HOME}/Downloads/b.iso",
                tamano_bytes=450 * MIB,
                movido_en=ahora,
            ),
        ]
    )
    escaner = EscanerFalso(
        LecturaCandidatos(candidatos=[], raices_escaneadas=RAICES_ESCANEADAS)
    )

    informe = AnalizarSistema(
        SensorFalso(),
        escaner=escaner,
        rutas=RutasFalsas(),
        inspector=InspectorFalso(),
        cuarentena=cuarentena,
        home=HOME,
    ).ejecutar(MAQUINA, So.LINUX)

    assert informe.cuarentena is not None
    assert informe.cuarentena.bytes_en_cuarentena == 750 * MIB
    assert informe.cuarentena.elementos == 2


def test_report_v1_valida_y_ultimo_snapshot_queda_poblado() -> None:
    ruta = f"{HOME}/Downloads/video.mkv"
    escaner = EscanerFalso(
        LecturaCandidatos(
            candidatos=[
                _candidato(ruta, 800, origen="descargas", es_dir=False),
                # Duplicado que resuelve a la misma ruta debe deduparse.
                _candidato(
                    f"{HOME}/Downloads/./video.mkv",
                    800,
                    origen="descargas",
                    es_dir=False,
                ),
            ],
            raices_escaneadas=RAICES_ESCANEADAS,
        )
    )
    rutas = RutasFalsas(mapeo={f"{HOME}/Downloads/./video.mkv": ruta})
    inspector = InspectorFalso(
        respuestas={
            ruta: LecturaConsecuencias(
                procesos=[ProcesoAbiertoInfo(pid=999, nombre="vlc")]
            )
        }
    )
    snapshot: dict[str, Candidato] = {"obsoleto": _candidato("/old", 600)}

    informe = AnalizarSistema(
        SensorFalso(),
        escaner=escaner,
        rutas=rutas,
        inspector=inspector,
        cuarentena=CuarentenaFalsa(),
        home=HOME,
        ultimo_snapshot=snapshot,
    ).ejecutar(MAQUINA, So.LINUX)

    volcado = informe.model_dump(by_alias=True, mode="json")
    assert ReportV1.model_validate(volcado) == informe
    assert informe.recomendaciones is not None
    assert len(informe.recomendaciones) == 1
    rec = informe.recomendaciones[0]
    assert rec.riesgo == Riesgo.ALTO
    assert rec.consecuencias is not None
    assert rec.consecuencias.procesos_abiertos is not None
    assert rec.consecuencias.procesos_abiertos[0].nombre == "vlc"
    assert list(snapshot.keys()) == [rec.id]
    assert snapshot[rec.id].ruta == ruta
    assert "obsoleto" not in snapshot
