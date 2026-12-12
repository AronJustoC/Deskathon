import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

type IconoCirculoProps = {
  icono: LucideIcon
  sobre: "tinte" | "blanco" | "oscuro"
}

/** Icono de estado compacto para cabeceras de tarjetas del panel. */
export function IconoCirculo({ icono: Icono, sobre }: IconoCirculoProps) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        sobre === "tinte" && "bg-white dark:bg-[#2A2A2E]",
        sobre === "blanco" && "bg-[#F4F5F7] dark:bg-[#2A2A2E]",
        sobre === "oscuro" && "bg-[#1F2937] text-white dark:bg-[#E5E7EB] dark:text-[#111827]"
      )}
    >
      <Icono className="size-5" strokeWidth={1.75} aria-hidden="true" />
    </span>
  )
}
