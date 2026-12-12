import { Badge } from "@/components/ui/badge"
import { cn } from "cn"
import { AnilloPorcentaje } from "../datos/AnilloPorcentaje"

export interface TarjetaRecursoProps {
  nombre: string
  cifra: string
  detalle: string
  valor: number
  color: string
  estado: string
  seleccionada: boolean
  onSelect: () => void
}

export function TarjetaRecurso({
  nombre,
  cifra,
  detalle,
  valor,
  color,
  estado,
  seleccionada,
  onSelect,
}: TarjetaRecursoProps) {
  const v = Math.min(100, Math.max(0, valor))
  return (
    <button
      type="button"
      aria-pressed={seleccionada}
      onClick={onSelect}
      className={cn(
        "flex min-h-11 w-full items-center gap-4 rounded-(--radio-tarjeta) border-2 border-transparent bg-white p-6 text-left text-[#111827] shadow-(--sombra-tarjeta)",
        
      )}
      style={seleccionada ? { borderColor: color } : undefined}
    >
      <AnilloPorcentaje className="size-16" color={color} etiqueta={nombre} valor={v} />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-sm text-[#4B5563]">{nombre}</span>
        <span className="text-2xl font-bold">{cifra}</span>
        <span className="text-sm text-[#4B5563]">{detalle}</span>
        <Badge variant={estado === "Atención" ? "atencion" : "bien"}>{estado}</Badge>
      </span>
    </button>
  )
}
