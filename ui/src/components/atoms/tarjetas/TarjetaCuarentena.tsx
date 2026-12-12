import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { IconoTile } from "@/components/icons/IconoTile"

export interface TarjetaCuarentenaProps {
  cifra: string
  elementos: number
  onRestaurar?: () => void
}

export function TarjetaCuarentena({ cifra, elementos, onRestaurar }: TarjetaCuarentenaProps) {
  return (
    <Card className="gap-3 border-0 bg-[#F8F0DE] p-6 text-[#111827]">
      <IconoTile icon="quarantine" tono="protect" className="self-start" />
      <h3 className="text-base font-semibold text-[#4B5563]">En cuarentena</h3>
      <p className="text-4xl font-bold">{cifra}</p>
      <p className="text-sm text-[#4B5563]">{elementos} {elementos === 1 ? "elemento" : "elementos"} · nada se borra</p>
      <Button onClick={onRestaurar} className="min-h-11 self-start rounded-full bg-[#111827] text-white hover:bg-[#111827]/90">Ver y restaurar</Button>
    </Card>
  )
}
