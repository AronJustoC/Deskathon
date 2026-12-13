import { Histograma } from "@/componentes/graficos/Histograma";
import { COLOR, COLOR_ANTERIOR } from "@/componentes/graficos/paleta";
import { Panel } from "@/componentes/Panel";
import { NOMBRE_RECURSO } from "@/componentes/TarjetaRecurso";
import type { ReportV1 } from "@/contrato/report_v1";
import { porcentajeRecurso, type Recurso } from "@/lib/recursos";
import { textos } from "@/textos/es";

const t = textos.dashboard;
const MAX_LECTURAS = 60;

function Leyenda({ color, texto }: { color: string; texto: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-2.5 rounded-sm"
        style={{ background: color }}
      />
      {texto}
    </span>
  );
}

/** Histograma del recurso: lecturas anteriores en claro, la última en fuerte. */
export function PanelHistorial({
  informe,
  historial,
  recurso,
}: {
  informe: ReportV1;
  /** De la más vieja a la más nueva; vacío usa solo `informe`. */
  historial: ReportV1[];
  recurso: Recurso;
}) {
  const lecturas = historial.length > 0 ? historial : [informe];
  const serie = lecturas
    .flatMap((r) => porcentajeRecurso(r, recurso) ?? [])
    .slice(-MAX_LECTURAS);
  const titulo = `${t.historial_titulo} · ${NOMBRE_RECURSO[recurso]}`;
  return (
    <Panel
      className="space-y-3"
      titulo={titulo}
      extra={
        <div className="flex items-center gap-4 text-[14px] text-[#6B6B80]">
          <Leyenda color={COLOR_ANTERIOR[recurso]} texto={t.leyenda_anterior} />
          <Leyenda color={COLOR[recurso]} texto={t.leyenda_actual} />
        </div>
      }
      estado={serie.length === 0 ? { tipo: "no_disponible" } : undefined}
    >
      <Histograma
        valores={serie}
        colorFuerte={COLOR[recurso]}
        colorClaro={COLOR_ANTERIOR[recurso]}
        etiqueta={`${titulo}: ${serie.length} ${t.lecturas}`}
        inicio={t.historial_inicio}
        ahora={t.historial_ahora}
      />
    </Panel>
  );
}
