import { CircleNotch } from "@phosphor-icons/react";
import { Button } from "@/componentes/ui/button";
import { cn } from "@/lib/utils";
import { textos } from "@/textos/es";

export const BOTON_PRIMARIO =
  "h-11 rounded-full bg-[#1C1C22] px-6 text-[15px] font-medium text-white hover:bg-[#33333D] disabled:opacity-50";
export const TARJETA_ZONA =
  "rounded-[28px] bg-white p-7 shadow-[0_2px_16px_rgb(90_60_30/0.06)]";
/** Tarjeta de un elemento dentro de una zona (propuesta, proceso). */
export const TARJETA_ITEM =
  "rounded-[22px] bg-[#FBF9F5] p-5 ring-1 ring-[#EDE6DA]";
/** Bloque de confirmación dentro de una tarjeta o zona. */
export const PANEL_CONFIRMACION = "rounded-2xl bg-[#F5F0E8] p-4";
export const BOTON_SECUNDARIO =
  "h-11 rounded-full bg-[#F5F0E8] px-6 text-[15px] font-medium text-[#1F1F2E] hover:bg-[#EDE6DA] disabled:opacity-50";

interface PastillasProps<T extends string> {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T | null;
  onElegir: (valor: T) => void;
  className?: string;
}

/** Selector de una opción con pastillas: fondo blanco, activa #1C1C22 con texto blanco. */
export function Pastillas<T extends string>({
  etiqueta,
  opciones,
  valor,
  onElegir,
  className,
}: PastillasProps<T>) {
  return (
    <fieldset className={cn("flex min-w-0 flex-wrap gap-2", className)}>
      <legend className="sr-only">{etiqueta}</legend>
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => onElegir(o.valor)}
          className={cn(
            "h-9 rounded-full px-4 text-[14px] font-medium transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B3D]",
            valor === o.valor
              ? "bg-[#1C1C22] text-white"
              : "bg-white text-[#1F1F2E] hover:bg-[#F5F0E8]",
          )}
        >
          {o.texto}
        </button>
      ))}
    </fieldset>
  );
}

/** Botón "Analizar": mismo estilo primario de la página; muestra el indicador mientras analiza. */
export function BotonAnalizar({
  analizando,
  disabled = false,
  onClick,
}: {
  analizando: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      className={cn(BOTON_PRIMARIO, analizando && "disabled:opacity-80")}
      disabled={disabled || analizando}
      aria-busy={analizando}
      onClick={onClick}
    >
      {analizando && (
        <CircleNotch
          aria-hidden="true"
          className="size-4 motion-safe:animate-spin"
        />
      )}
      {analizando ? textos.analisis.analizando : textos.analisis.analizar}
    </Button>
  );
}
