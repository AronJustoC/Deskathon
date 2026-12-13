import { BOTON_PRIMARIO } from "@/componentes/controles";
import { COLOR } from "@/componentes/graficos/paleta";
import { Barra, Panel } from "@/componentes/Panel";
import { buttonVariants } from "@/componentes/ui/button";
import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { cn } from "@/lib/utils";
import { textos } from "@/textos/es";

const t = textos.dashboard;

/** Resumen de lo liberable en disco: total, espacio libre antes y después. */
export function PanelRecomendacion({ informe }: { informe: ReportV1 }) {
  const recs = informe.recomendaciones ?? [];
  const total = recs.reduce((suma, r) => suma + r.tamano_bytes, 0);
  const disco = informe.disco;
  const hayDisco = disco?.libre_bytes != null && !!disco.total_bytes;
  const libreAhora = hayDisco ? (disco.libre_bytes ?? 0) : 0;
  const totalDisco = disco?.total_bytes ?? 0;
  return (
    <Panel
      className="flex flex-col gap-4 bg-[#F6EFE3]"
      titulo={t.recomendamos}
      estado={
        recs.length === 0
          ? { tipo: "vacio", mensaje: t.nada_que_liberar }
          : undefined
      }
    >
      <p className="text-[20px] font-semibold">
        {`${t.puedes_liberar} ${formatoBytes(total)}`}
      </p>
      <p className="text-[15px] text-[#6B6B80]">
        {`${recs.length} ${t.elementos}`}
      </p>
      {hayDisco && (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-[14px]">
              <span>{t.libre_ahora}</span>
              <span>{formatoBytes(libreAhora)}</span>
            </div>
            <Barra
              porcentaje={(libreAhora / totalDisco) * 100}
              color={COLOR.disco}
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[14px]">
              <span>{t.libre_despues}</span>
              <span>{formatoBytes(libreAhora + total)}</span>
            </div>
            <Barra
              porcentaje={((libreAhora + total) / totalDisco) * 100}
              color="#22C55E"
            />
          </div>
        </div>
      )}
      <a
        href="/liberar"
        className={cn(buttonVariants(), BOTON_PRIMARIO, "mt-auto")}
      >
        {t.ver_recomendaciones}
      </a>
    </Panel>
  );
}
