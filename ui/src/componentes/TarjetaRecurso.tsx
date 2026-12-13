import { Anillo } from "@/componentes/graficos/Anillo";
import { COLOR, FONDO_RECURSO, PISTA } from "@/componentes/graficos/paleta";
import { Chip } from "@/componentes/Panel";
import type { ReportV1 } from "@/contrato/report_v1";
import {
  detalleRecurso,
  porcentajeRecurso,
  type Recurso,
  UMBRAL_ATENCION,
} from "@/lib/recursos";
import { cn } from "@/lib/utils";
import { textos } from "@/textos/es";

const t = textos.dashboard;

export const NOMBRE_RECURSO: Record<Recurso, string> = {
  ram: t.ram,
  cpu: t.cpu,
  disco: t.disco,
};

export function razonDe(
  informe: ReportV1,
  recurso: Recurso,
): string | undefined {
  const r = informe.no_disponible;
  return recurso === "cpu" ? (r["cpu.porcentaje"] ?? r.cpu) : r[recurso];
}

/** Tarjeta-radio de un recurso: anillo de uso, detalle y chips de estado. */
export function TarjetaRecurso({
  recurso,
  informe,
  activa,
  onElegir,
}: {
  recurso: Recurso;
  informe: ReportV1;
  activa: boolean;
  onElegir: () => void;
}) {
  const pct = porcentajeRecurso(informe, recurso);
  const detalle = detalleRecurso(informe, recurso);
  const razon = razonDe(informe, recurso);
  const atencion = (pct ?? 0) >= UMBRAL_ATENCION;
  const nombre = NOMBRE_RECURSO[recurso];
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-5 rounded-[28px] p-6 shadow-[0_1px_2px_rgb(15_15_40/0.04),0_8px_28px_rgb(15_15_40/0.06)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgb(15_15_40/0.05),0_16px_40px_rgb(15_15_40/0.10)] focus-within:ring-2 focus-within:ring-[#FF6B3D] focus-within:ring-offset-2",
        activa ? "text-white" : "text-[#1F1F2E]",
      )}
      style={{ background: activa ? "#111827" : FONDO_RECURSO[recurso] }}
    >
      <input
        type="radio"
        name="recurso"
        value={recurso}
        checked={activa}
        onChange={onElegir}
        className="sr-only"
      />
      <div className="flex items-center gap-4">
        <Anillo
          porcentaje={pct}
          color={activa ? "#FFFFFF" : COLOR[recurso]}
          pista={activa ? "rgb(255 255 255 / 0.3)" : PISTA}
          etiqueta={
            pct == null
              ? `${nombre}: ${t.no_disponible}`
              : `${nombre}: ${pct.toFixed(1)}%`
          }
        >
          {pct == null ? "—" : `${Math.round(pct)}%`}
        </Anillo>
        <div className="min-w-0">
          <p className="text-[17px] font-semibold">{nombre}</p>
          {pct == null ? (
            <p className="text-[14px]">
              {t.no_disponible}
              {razon ? `: ${razon}` : ""}
            </p>
          ) : (
            detalle && <p className="text-[14px]">{detalle}</p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {pct != null &&
          (atencion ? (
            <Chip tono={activa ? "blanco" : "atencion"}>{t.chip_atencion}</Chip>
          ) : (
            <Chip tono={activa ? "blanco" : "bien"}>{t.chip_bien}</Chip>
          ))}
        {activa && <Chip tono="blanco">{t.chip_viendo}</Chip>}
      </div>
    </label>
  );
}
