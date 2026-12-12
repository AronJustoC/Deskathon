"""Caso de uso: leer el sistema por el puerto y armar report@1."""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

from companion.application.ports import SensorPort
from companion.contract.report_v1 import (
    Cpu,
    Disco,
    Procesos,
    ProcesoTop,
    Ram,
    ReportV1,
    So,
)

TOP_PROCESOS = 5


class AnalizarSistema:
    def __init__(self, sensor: SensorPort) -> None:
        self._sensor = sensor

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
            recomendaciones=None,
            cuarentena=None,
            no_disponible=nd,
        )
