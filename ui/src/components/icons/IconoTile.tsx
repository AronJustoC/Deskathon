import { cn } from "cn"
import { icons, type IconName } from "./glifos"

export type Tono = "measure" | "recommend" | "warning" | "approve" | "protect" | "muted"
export type VarianteTile = "do" | "closing"

const glifo: Record<Tono, string> = {
  measure: "text-medir",
  recommend: "text-recomendar",
  warning: "text-aviso",
  approve: "text-aprobar",
  protect: "text-proteger",
  muted: "text-[#858585] opacity-80",
}

const caja: Record<VarianteTile, string> = {
  do: "flex min-h-[126px] flex-col items-center justify-center gap-3 rounded-[20px] border border-(--pista) px-2.5 py-4 shadow-(--sombra-tarjeta)",
  closing: "grid size-[68px] place-items-center rounded-[19px] shadow-(--sombra-tarjeta)",
}

const svgTam: Record<VarianteTile, string> = { do: "size-[27px]", closing: "size-7" }

export interface IconoTileProps extends Omit<React.ComponentProps<"div">, "children"> {
  icon: IconName
  tono: Tono
  etiqueta?: string
  variante?: VarianteTile
}

export function IconoTile({ icon, tono, etiqueta, variante = "closing", className, ...props }: IconoTileProps) {
  const trazos = [...icons[icon], ...(tono === "muted" ? icons.slash : [])].join("")
  return (
    <div className={cn("bg-white", caja[variante], className)} {...props}>
      <svg
        className={cn(svgTam[variante], glifo[tono])}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: trazos }}
      />
      {etiqueta && (
        <span className={cn("text-sm font-[550] leading-[1.35]", variante === "do" && glifo[tono].replace(" opacity-80", ""))}>{etiqueta}</span>
      )}
    </div>
  )
}
