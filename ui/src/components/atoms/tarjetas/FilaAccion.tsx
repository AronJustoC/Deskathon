import { Play } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface FilaAccionProps {
  texto: string
  onAccion: () => void
}

export function FilaAccion({ texto, onAccion }: FilaAccionProps) {
  return (
    <div className="flex items-center justify-between gap-4 text-[#111827]">
      <span>{texto}</span>
      <Button size="icon" onClick={onAccion} aria-label={`Reproducir: ${texto}`} className="size-11 rounded-full">
        <Play aria-hidden="true" />
      </Button>
    </div>
  )
}
