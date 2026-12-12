import { Button } from "@/components/ui/button"
import { BarraProgreso } from "@/components/ui/barra-progreso"
import { Card } from "@/components/ui/card"
import { IconoTile } from "@/components/icons/IconoTile"

export interface TarjetaRecomendacionProps {
  titulo: string
  detalle: string
  ahora: number
  despues: number
  onAccion: () => void
  onVerPorQue?: () => void
}

function Barra({ etiqueta, valor, color }: { etiqueta: string; valor: number; color: string }) {
  const v = Math.min(100, Math.max(0, valor))
  return (
    <div className="flex items-center gap-3 text-sm text-[#4B5563]">
      <span className="w-16 shrink-0">{etiqueta}</span>
      <BarraProgreso aria-label={`${etiqueta} ${v}%`} className="flex-1 bg-white" color={color} valor={v} />
      <span className="w-10 text-right">{v}%</span>
    </div>
  )
}

export function TarjetaRecomendacion({ titulo, detalle, ahora, despues, onAccion, onVerPorQue }: TarjetaRecomendacionProps) {
  return (
    <Card className="gap-4 border-0 bg-[#F8F0DE] p-6 text-[#111827]">
      <div className="flex items-start gap-4">
        <IconoTile icon="trash" tono="warning" className="shrink-0" />
        <div>
          <h3 className="text-lg font-semibold">{titulo}</h3>
          <p className="text-[#4B5563]">{detalle}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Barra etiqueta="Ahora" valor={ahora} color="#4B5563" />
        <Barra etiqueta="Después" valor={despues} color="#15803D" />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onAccion} className="min-h-11 rounded-full bg-[#111827] text-white hover:bg-[#111827]/90">Mover a cuarentena</Button>
        <Button variant="secondary" onClick={onVerPorQue} className="min-h-11 rounded-full">Ver por qué</Button>
      </div>
    </Card>
  )
}
