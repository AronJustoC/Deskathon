import { type ReactNode, useId } from "react";
import { TARJETA_ZONA } from "@/componentes/controles";
import { cn } from "@/lib/utils";
import { textos } from "@/textos/es";

const t = textos.dashboard;
const TEXTO = "text-[15px] text-[#6B6B80]";

/** Estados uniformes de un panel: lo que muestra cuando no hay contenido que pintar. */
export type EstadoPanelProps =
  | { tipo: "cargando"; mensaje?: string }
  | { tipo: "vacio"; mensaje: string }
  | { tipo: "no_disponible"; razon?: string }
  | { tipo: "error"; razon?: string; titulo?: string };

export function EstadoPanel(estado: EstadoPanelProps) {
  switch (estado.tipo) {
    case "cargando":
      return (
        <p role="status" aria-busy="true" className={TEXTO}>
          {estado.mensaje ?? t.cargando}
        </p>
      );
    case "vacio":
      return <p className={TEXTO}>{estado.mensaje}</p>;
    case "no_disponible":
      return (
        <p className={TEXTO}>
          {t.no_disponible}
          {estado.razon ? `: ${estado.razon}` : ""}
        </p>
      );
    case "error":
      return (
        <p role="alert" className="text-[15px] text-[#B91C1C]">
          {estado.titulo ?? t.error}
          {estado.razon ? `: ${estado.razon}` : ""}
        </p>
      );
  }
}

/**
 * Tarjeta de contenido. Con `titulo` pinta el encabezado (h3) y se nombra por él;
 * con `estado` reemplaza el contenido por el estado uniforme.
 */
export function Panel({
  className,
  children,
  id,
  titulo,
  extra,
  estado,
}: {
  className?: string;
  children?: ReactNode;
  id?: string;
  titulo?: ReactNode;
  extra?: ReactNode;
  estado?: EstadoPanelProps;
}) {
  const tituloId = useId();
  return (
    <section
      id={id}
      aria-labelledby={titulo ? tituloId : undefined}
      className={cn(TARJETA_ZONA, className)}
    >
      {titulo && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id={tituloId} className="text-[17px] font-semibold">
            {titulo}
          </h3>
          {extra}
        </div>
      )}
      {estado ? <EstadoPanel {...estado} /> : children}
    </section>
  );
}

export function Chip({
  tono,
  children,
}: {
  tono: "bien" | "atencion" | "neutro" | "blanco";
  children: ReactNode;
}) {
  const estilos = {
    bien: "bg-[#FF6B3D]/12 text-[#C2410C]",
    atencion: "bg-[#C2410C] text-white",
    neutro: "bg-white/60 text-[#1F1F2E]",
    blanco: "bg-white/25 text-white",
  }[tono];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-[13px] font-medium tracking-[-0.005em]",
        estilos,
      )}
    >
      {children}
    </span>
  );
}

export function Barra({
  porcentaje,
  color,
}: {
  porcentaje: number;
  color: string;
}) {
  return (
    <div aria-hidden="true" className="h-2 w-full rounded-full bg-white/60">
      <div
        className="h-2 rounded-full transition-[width] duration-500 ease-out"
        style={{
          width: `${Math.min(Math.max(porcentaje, 0), 100)}%`,
          background: color,
        }}
      />
    </div>
  );
}
