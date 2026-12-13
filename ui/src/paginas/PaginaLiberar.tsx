import { Sparkle } from "@phosphor-icons/react";
import { TARJETA_ZONA } from "@/componentes/controles";
import { ZonaCabecera } from "@/componentes/ZonaCabecera";
import type { QuarantineSalida } from "@/contrato/api_v1";
import type { ReportV1 } from "@/contrato/report_v1";
import { type Recurso, tieneModulo } from "@/lib/recursos";
import { textos } from "@/textos/es";
import { AnalisisAgente } from "@/zonas/AnalisisAgente";
import { CuarentenaDisco } from "@/zonas/CuarentenaDisco";
import { LiberacionProcesos } from "@/zonas/LiberacionProcesos";
import { Recomendaciones } from "@/zonas/Recomendaciones";
import { SelectorRecurso } from "./SelectorRecurso";

const TITULO: Record<Recurso, string> = {
  disco: textos.liberar.titulo_disco,
  ram: textos.liberacion.titulo_ram,
  cpu: textos.liberacion.titulo_cpu,
};

/**
 * /liberar: un solo flujo por recurso. Elegir recurso, analizar con el asistente,
 * revisar cada propuesta y actuar. Las reglas fijas y la cuarentena (solo disco)
 * quedan debajo como apoyo.
 */
export function PaginaLiberar({
  informe,
  recurso,
  onElegirRecurso,
  cuarentena,
  cambioCuarentena,
  onMover,
  onCambioCuarentena,
}: {
  informe: ReportV1;
  recurso: Recurso;
  onElegirRecurso: (r: Recurso) => void;
  cuarentena: QuarantineSalida | null;
  cambioCuarentena: string | null;
  onMover: (ids: string[]) => void;
  onCambioCuarentena: () => void;
}) {
  const t = textos.liberar;
  return (
    <section aria-labelledby="zona-liberar" className="space-y-5">
      <SelectorRecurso recurso={recurso} onElegir={onElegirRecurso} />
      <ZonaCabecera
        id="zona-liberar"
        icono={Sparkle}
        titulo={TITULO[recurso]}
        descripcion={t.desc[recurso]}
      />
      <div className={TARJETA_ZONA}>
        {recurso === "disco" ? (
          <AnalisisAgente
            sistema={informe.recomendaciones_sistema}
            recomendaciones={informe.recomendaciones}
            onEjecutarPlan={onMover}
          />
        ) : (
          // Cerrar o bajar prioridad exige el análisis vigente: va con él.
          <LiberacionProcesos key={recurso} recurso={recurso} />
        )}
      </div>
      {tieneModulo(recurso, "recomendaciones") && (
        <div
          className={`${TARJETA_ZONA} space-y-4 border border-dashed border-[#D9D2C5]`}
          data-testid="recomendaciones-reglas"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-[#EDE6DA] px-3 py-1 font-medium text-[#4B4B5E] text-[13px]">
              {t.sin_ia}
            </span>
            <p className="text-[#6B6B80] text-[15px]">{t.sin_ia_aviso}</p>
          </div>
          <Recomendaciones
            recurso={recurso}
            recomendaciones={informe.recomendaciones ?? []}
            sistema={informe.recomendaciones_sistema}
            noDisponible={informe.no_disponible}
            onMover={onMover}
          />
        </div>
      )}
      {tieneModulo(recurso, "cuarentena") && (
        <CuarentenaDisco
          datos={cuarentena}
          cambio={cambioCuarentena}
          onCambio={onCambioCuarentena}
        />
      )}
    </section>
  );
}
