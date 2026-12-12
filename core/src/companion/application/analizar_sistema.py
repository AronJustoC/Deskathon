"""Caso de uso: leer el sistema por el puerto y armar report@1."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID, uuid4

from companion.application.ports import (
    Candidato,
    DirectoryScannerPort,
    LecturaProceso,
    OcupacionDiscoPort,
    PathResolverPort,
    ProcessInspectorPort,
    QuarantinePort,
    SensorPort,
)
from companion.contract.report_v1 import (
    Consecuencias,
    Cpu,
    Cuarentena,
    Disco,
    OcupacionCarpeta,
    ProcesoAbierto,
    Procesos,
    ProcesoTop,
    Ram,
    Recomendacion,
    RecomendacionSistema,
    ReportV1,
    Riesgo,
    So,
    Tipo,
)
from companion.domain.reglas import (
    clasificar,
    es_protegida,
    id_recomendacion,
    supera_umbral,
)
from companion.domain.reglas_sistema import cpu_sostenida
from companion.domain.textos import TipoItem, riesgo, textos

TOP_PROCESOS = 5


class AnalizarSistema:
    def __init__(
        self,
        sensor: SensorPort,
        escaner: DirectoryScannerPort | None = None,
        rutas: PathResolverPort | None = None,
        inspector: ProcessInspectorPort | None = None,
        cuarentena: QuarantinePort | None = None,
        home: str | None = None,
        ultimo_snapshot: dict[str, Candidato] | None = None,
        ultimas_sistema: dict[str, RecomendacionSistema] | None = None,
        ocupacion: OcupacionDiscoPort | None = None,
    ) -> None:
        self._ultimas_sistema = ultimas_sistema
        self._ocupacion = ocupacion
        self._sensor = sensor
        self._escaner = escaner
        self._rutas = rutas
        self._inspector = inspector
        self._cuarentena = cuarentena
        self._home = home
        self._ultimo_snapshot = ultimo_snapshot

    def ejecutar(self, machine_id: UUID, so: So) -> ReportV1:
        nd: dict[str, str] = {}

        def marca(ruta: str, valor: object, razon: str | None) -> None:
            # Convención del contrato: campo None => razón bajo la ruta del campo.
            if valor is None and razon:
                nd[ruta] = razon

        c = self._sensor.cpu()
        marca("cpu.porcentaje", c.porcentaje, c.razon)
        marca("cpu.nucleos", c.nucleos, c.razon)
        r = self._sensor.ram()
        marca("ram.usado_bytes", r.usado_bytes, r.razon)
        marca("ram.total_bytes", r.total_bytes, r.razon)
        d = self._sensor.disco()
        marca("disco.libre_bytes", d.libre_bytes, d.razon)
        marca("disco.total_bytes", d.total_bytes, d.razon)
        marca("disco.punto_montaje", d.punto_montaje, d.razon)
        p = self._sensor.procesos_top(TOP_PROCESOS)
        marca("procesos.total", p.total, p.razon)
        marca("procesos.top", p.top, p.razon)
        top = None
        if p.top is not None:
            top = []
            for i, x in enumerate(p.top):
                marca(
                    f"procesos.top[{i}].cpu_porcentaje", x.cpu_porcentaje, x.razon_cpu
                )
                marca(
                    f"procesos.top[{i}].memoria_bytes", x.memoria_bytes, x.razon_memoria
                )
                marca(
                    f"procesos.top[{i}].create_time", x.create_time, x.razon_create_time
                )
                top.append(
                    ProcesoTop(
                        pid=x.pid,
                        nombre=x.nombre,
                        cpu_porcentaje=x.cpu_porcentaje,
                        memoria_bytes=x.memoria_bytes,
                        create_time=x.create_time,
                    )
                )

        recomendaciones, cuarentena = self._analizar_limpieza(nd)
        recomendaciones_sistema = self._cpu_alta(p.top)
        if self._ultimas_sistema is not None:
            # Fuente de verdad del servidor: el renice busca pid y create_time aquí.
            # Sin clear(): quitar solo las caducas evita un hueco donde una vigente no existe.
            nuevas = {r.id: r for r in recomendaciones_sistema or []}
            for caduca in self._ultimas_sistema.keys() - nuevas.keys():
                self._ultimas_sistema.pop(caduca, None)
            self._ultimas_sistema.update(nuevas)
        ocupacion_disco, incompleto = self._leer_ocupacion(nd)

        return ReportV1(
            schema="report@1",
            generado_en=datetime.now(UTC),
            machine_id=machine_id,
            report_id=uuid4(),
            so=so,
            cpu=Cpu(porcentaje=c.porcentaje, nucleos=c.nucleos),
            ram=Ram(usado_bytes=r.usado_bytes, total_bytes=r.total_bytes),
            disco=Disco(
                libre_bytes=d.libre_bytes,
                total_bytes=d.total_bytes,
                punto_montaje=d.punto_montaje,
            ),
            procesos=Procesos(total=p.total, top=top),
            recomendaciones=recomendaciones,
            cuarentena=cuarentena,
            ocupacion_disco=ocupacion_disco,
            incompleto=incompleto,
            no_disponible=nd,
            recomendaciones_sistema=recomendaciones_sistema,
        )

    def _cpu_alta(self, top: list[LecturaProceso] | None) -> list[RecomendacionSistema]:
        """CPU de los procesos del top en esta lectura. Sin muestra previa no recomienda."""
        if top is None:
            return []
        recs: list[RecomendacionSistema] = []
        for x in top:
            if x.cpu_porcentaje is None:
                continue  # primera lectura de ese proceso: no hay CPU que medir aún
            if rec := cpu_sostenida(x.pid, x.nombre, x.create_time, x.cpu_porcentaje):
                recs.append(rec)
        return recs

    def _leer_ocupacion(
        self, nd: dict[str, str]
    ) -> tuple[list[OcupacionCarpeta] | None, bool]:
        if self._ocupacion is None:
            return None, False
        home = self._home if self._home is not None else str(Path.home())
        lectura = self._ocupacion.top(home)
        if lectura is None:
            nd["ocupacion_disco"] = "no_disponible"
            return None, False
        carpetas, incompleto = lectura
        return [
            OcupacionCarpeta(nombre=c.nombre, bytes=c.bytes) for c in carpetas
        ], incompleto

    def _analizar_limpieza(
        self, nd: dict[str, str]
    ) -> tuple[list[Recomendacion] | None, Cuarentena | None]:
        """Genera recomendaciones y estado de cuarentena si están todos los puertos."""
        if (
            self._escaner is None
            or self._rutas is None
            or self._inspector is None
            or self._cuarentena is None
        ):
            return None, None

        home_str = self._home if self._home is not None else str(Path.home())
        raiz_cuarentena = self._cuarentena.raiz()
        lectura_cand = self._escaner.candidatos()

        if (
            lectura_cand.incompleto or not lectura_cand.candidatos
        ) and lectura_cand.razon:
            nd["recomendaciones"] = lectura_cand.razon

        aceptados: list[tuple[str, TipoItem, str, Candidato]] = []
        vistos: set[str] = set()
        for cand in lectura_cand.candidatos:
            if not supera_umbral(cand.tamano_bytes, cand.origen):
                continue
            ruta_resuelta = self._rutas.resolver(cand.ruta)
            if es_protegida(
                ruta_resuelta,
                home=home_str,
                raiz_cuarentena=raiz_cuarentena,
                es_repo_git=self._rutas.es_repo_git(ruta_resuelta),
                es_bd=self._rutas.es_bd(ruta_resuelta),
                raices_permitidas=lectura_cand.raices_escaneadas,
            ):
                continue
            tipo = clasificar(cand.origen, cand.nombre)
            rec_id = id_recomendacion(tipo, ruta_resuelta)
            if rec_id in vistos:
                continue
            vistos.add(rec_id)
            aceptados.append((rec_id, tipo, ruta_resuelta, cand))

        mapa_cons = (
            self._inspector.abiertos([ruta for _, _, ruta, _ in aceptados])
            if aceptados
            else {}
        )

        recomendaciones: list[Recomendacion] = []
        for rec_id, tipo, ruta_resuelta, cand in aceptados:
            lect_cons = mapa_cons.get(ruta_resuelta)
            if lect_cons is None or lect_cons.procesos is None:
                consecuencias = None
                n_abiertos = None
                razon_cons = (
                    lect_cons.razon
                    if (lect_cons and lect_cons.razon)
                    else "no_disponible"
                )
                nd[f"recomendaciones[{rec_id}].consecuencias"] = razon_cons
            else:
                lista = [
                    ProcesoAbierto(pid=proc.pid, nombre=proc.nombre)
                    for proc in lect_cons.procesos
                ]
                consecuencias = Consecuencias(
                    procesos_abiertos=lista, programas=list(lista)
                )
                n_abiertos = len(lista)

            nivel_riesgo = riesgo(tipo, n_abiertos)
            beneficio_txt, riesgo_txt = textos(tipo, cand.tamano_bytes, cand.nombre)
            recomendaciones.append(
                Recomendacion(
                    id=rec_id,
                    tipo=Tipo(tipo),
                    ruta=ruta_resuelta,
                    tamano_bytes=cand.tamano_bytes,
                    riesgo=Riesgo(nivel_riesgo),
                    beneficio_texto=beneficio_txt,
                    riesgo_texto=riesgo_txt,
                    consecuencias=consecuencias,
                )
            )

        if self._ultimo_snapshot is not None:
            self._ultimo_snapshot.clear()
            for rec_id, _, ruta_resuelta, cand in aceptados:
                self._ultimo_snapshot[rec_id] = Candidato(
                    ruta=ruta_resuelta,
                    tamano_bytes=cand.tamano_bytes,
                    es_dir=cand.es_dir,
                    origen=cand.origen,
                    nombre=cand.nombre,
                )

        entradas = self._cuarentena.listar()
        cuarentena = Cuarentena(
            bytes_en_cuarentena=sum(e.tamano_bytes for e in entradas),
            elementos=len(entradas),
        )
        return recomendaciones, cuarentena


def analizar_en_vivo(sensor: SensorPort, machine_id: UUID, so: So) -> ReportV1:
    """Lee los sensores sin calcular recomendaciones ni estado de cuarentena."""
    reporte = AnalizarSistema(sensor).ejecutar(machine_id, so)
    reporte.no_disponible["recomendaciones"] = "solo_en_snapshot"
    reporte.no_disponible["cuarentena"] = "solo_en_snapshot"
    reporte.no_disponible["recomendaciones_sistema"] = "solo_en_snapshot"
    reporte.no_disponible["ocupacion_disco"] = "solo_en_snapshot"
    return reporte
