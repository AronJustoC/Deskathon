import { Pulse, Sparkle } from "@phosphor-icons/react";
import { BOTON_SECUNDARIO } from "@/componentes/controles";
import { PanelHistorial } from "@/componentes/PanelHistorial";
import { PanelProcesos } from "@/componentes/PanelProcesos";
import { PanelRecomendacion } from "@/componentes/PanelRecomendacion";
import { PanelReparto } from "@/componentes/PanelReparto";
import { TarjetaRecurso } from "@/componentes/TarjetaRecurso";
import { TarjetasAccion } from "@/componentes/TarjetasAccion";
import { Titular } from "@/componentes/Titular";
import { Button } from "@/componentes/ui/button";
import { ZonaCabecera } from "@/componentes/ZonaCabecera";
import { porcentajeRecurso, RECURSOS, type Recurso } from "@/lib/recursos";
import { cn } from "@/lib/utils";
import type { ReportV1 } from "../contrato/report_v1";
import { formatoFecha } from "../formato";
import { textos } from "../textos/es";

const t = textos.dashboard;

type Props = {
  informe: ReportV1;
  /** Lecturas anteriores, de la más vieja a la más nueva, para el histograma. */
  historial?: ReportV1[];
  /** Relee el snapshot; solo se ofrece cuando no hay datos en vivo. */
  onReconectar?: () => void;
  reconectando?: boolean;
  enVivo?: boolean;
  /** Recurso elegido en el paso 1; lo controla App para filtrar recomendaciones. */
  recurso: Recurso;
  onElegirRecurso: (recurso: Recurso) => void;
};

// Textos de zonas: locales a esta vista, como en Recomendaciones.
const etZonas = {
  consumo_titulo: "Qué lo consume",
  consumo_desc: "Procesos, reparto y tendencia del recurso elegido.",
  accion_titulo: "Qué puedes liberar",
  accion_desc: "Resumen por tipo. Revisa cada grupo antes de moverlo.",
} as const;

export function Dashboard({
  informe,
  historial = [],
  onReconectar,
  reconectando = false,
  enVivo = false,
  recurso,
  onElegirRecurso,
}: Props) {
  const porcentajes = {
    ram: porcentajeRecurso(informe, "ram"),
    cpu: porcentajeRecurso(informe, "cpu"),
    disco: porcentajeRecurso(informe, "disco"),
  };

  return (
    <section id="estado" className="space-y-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Titular porcentajes={porcentajes} />
          <p className="text-[15px] text-[#6B6B80]">
            {t.ultima_lectura}:{" "}
            <time data-testid="lectura-hora" dateTime={informe.generado_en}>
              {formatoFecha(informe.generado_en)}
            </time>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-10 items-center rounded-full bg-white/60 px-5 text-[15px] backdrop-blur-xl font-medium text-[#1F1F2E] ring-1 ring-white/70">
            {`${t.equipo} · ${t.so[informe.so]}`}
          </span>
          {!enVivo && onReconectar && (
            <Button
              className={BOTON_SECUNDARIO}
              onClick={onReconectar}
              disabled={reconectando}
              aria-busy={reconectando}
              title={t.reconectar_ayuda}
            >
              {reconectando ? t.reconectando : t.reconectar}
            </Button>
          )}
        </div>
      </header>

      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="sr-only">{t.paso1}</legend>
        {RECURSOS.map((r) => (
          <TarjetaRecurso
            key={r}
            recurso={r}
            informe={informe}
            activa={recurso === r}
            onElegir={() => onElegirRecurso(r)}
          />
        ))}
      </fieldset>

      <div className="space-y-6">
        <ZonaCabecera
          id="zona-consumo"
          icono={Pulse}
          titulo={etZonas.consumo_titulo}
          descripcion={etZonas.consumo_desc}
        />
        {/* Procesos solo existen para ram/cpu; Recomendacion (archivos) solo para disco. */}
        <div
          className={cn(
            "grid gap-4",
            recurso === "disco"
              ? "lg:grid-cols-2"
              : "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]",
          )}
        >
          {recurso !== "disco" && (
            <PanelProcesos
              informe={informe}
              recurso={recurso}
              enVivo={enVivo}
            />
          )}
          <PanelReparto informe={informe} recurso={recurso} />
          {recurso === "disco" && <PanelRecomendacion informe={informe} />}
        </div>
        <PanelHistorial
          informe={informe}
          historial={historial}
          recurso={recurso}
        />
      </div>

      {recurso === "disco" && (
        <div className="space-y-6">
          <ZonaCabecera
            id="zona-accion"
            icono={Sparkle}
            titulo={etZonas.accion_titulo}
            descripcion={etZonas.accion_desc}
          />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <TarjetasAccion informe={informe} />
          </div>
        </div>
      )}
    </section>
  );
}
