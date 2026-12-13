import { useState } from "react";
import { COLOR } from "@/componentes/graficos/paleta";
import { Barra, Panel } from "@/componentes/Panel";
import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import type { Recurso } from "@/lib/recursos";
import { textos } from "@/textos/es";

const t = textos.dashboard;
const TOP_VISIBLES = 4;

/** Procesos que más usan RAM o CPU, con barra relativa al mayor. */
export function PanelProcesos({
  informe,
  recurso,
  enVivo,
}: {
  informe: ReportV1;
  recurso: Recurso;
  enVivo: boolean;
}) {
  const [todos, setTodos] = useState(false);
  const top = informe.procesos?.top ?? null;
  const maximo = Math.max(
    1,
    ...(top ?? []).map((v) =>
      recurso === "cpu" ? (v.cpu_porcentaje ?? 0) : (v.memoria_bytes ?? 0),
    ),
  );
  const visibles = todos ? top : top?.slice(0, TOP_VISIBLES);
  const vacio = !visibles || visibles.length === 0;

  return (
    <Panel
      className="space-y-4"
      titulo={t.usando[recurso]}
      extra={
        enVivo && (
          <span className="inline-flex shrink-0 items-center gap-2 text-[14px] text-[#6B6B80]">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-[#FF6B3D] motion-safe:animate-pulse"
            />
            {t.en_vivo}
          </span>
        )
      }
      estado={vacio ? { tipo: "vacio", mensaje: t.sin_procesos } : undefined}
    >
      <ul className="space-y-3">
        {visibles?.map((p) => {
          const bruto =
            recurso === "cpu"
              ? (p.cpu_porcentaje ?? null)
              : (p.memoria_bytes ?? null);
          const texto =
            recurso === "cpu"
              ? p.cpu_porcentaje == null
                ? "—"
                : `${p.cpu_porcentaje.toFixed(1)}%`
              : formatoBytes(p.memoria_bytes);
          return (
            <li key={p.pid} className="space-y-1">
              <div className="flex justify-between gap-2 text-[15px]">
                <span className="truncate font-medium">{p.nombre}</span>
                <span className="text-[#6B6B80]">{texto}</span>
              </div>
              <Barra
                porcentaje={bruto == null ? 0 : (bruto / maximo) * 100}
                color={COLOR[recurso]}
              />
            </li>
          );
        })}
      </ul>
      {top && top.length > TOP_VISIBLES && (
        <button
          type="button"
          aria-expanded={todos}
          onClick={() => setTodos((v) => !v)}
          className="rounded-sm text-[15px] font-medium text-[#C2410C] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B3D]"
        >
          {`${todos ? t.ver_menos_procesos : t.ver_mas_procesos} (${top.length})`}
        </button>
      )}
    </Panel>
  );
}
