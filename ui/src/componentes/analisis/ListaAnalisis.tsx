import type { ReactNode } from "react";
import { Chip, EstadoPanel } from "@/componentes/Panel";
import { textos } from "@/textos/es";

/** Lista de propuestas del asistente con su estado vacío; los hijos son `TarjetaAnalisis`. */
export function ListaAnalisis({
  total,
  vacio = textos.analisis.sin_propuestas,
  accionesLista,
  children,
}: {
  total: number;
  vacio?: string;
  /** Acción sobre toda la lista (p. ej. ejecutar el plan completo). */
  accionesLista?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={textos.analisis.propuestas} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em]">
          {textos.analisis.propuestas}
          {total > 0 && <Chip tono="bien">{total}</Chip>}
        </h4>
        {accionesLista}
      </div>
      {total === 0 ? (
        <EstadoPanel tipo="vacio" mensaje={vacio} />
      ) : (
        <ol className="space-y-4">{children}</ol>
      )}
    </section>
  );
}
