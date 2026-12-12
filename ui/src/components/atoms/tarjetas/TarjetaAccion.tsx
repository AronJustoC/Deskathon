import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { IconoTile, type Tono } from "@/components/icons/IconoTile"
import type { IconName } from "@/components/icons/glifos"

export interface TarjetaAccionProps {
  icono: IconName
  tono?: Tono
  titulo: string
  cifra: string
  estado: string
  accion: ReactNode
}

export function TarjetaAccion({ icono, tono = "measure", titulo, cifra, estado, accion }: TarjetaAccionProps) {
  return (
    <Card className="gap-4 border-0 p-6 text-[#111827]">
      <div className="flex items-start justify-between">
        <IconoTile icon={icono} tono={tono} />
        <Badge>{estado}</Badge>
      </div>
      <h3 className="text-base font-semibold text-[#4B5563]">{titulo}</h3>
      <p className="text-4xl font-bold">{cifra}</p>
      {accion}
    </Card>
  )
}
