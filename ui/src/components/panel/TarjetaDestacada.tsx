import { ArrowRight, CircleCheck, HardDrive } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { textos } from "@/textos/es"
import { IconoCirculo } from "./Tarjetas"

export function TarjetaDestacada({
  variante,
  liberable,
  onVerQueLiberar,
  onAnalizar,
}: {
  variante: "aviso" | "bien"
  liberable: string
  onVerQueLiberar: () => void
  onAnalizar: () => void
}) {
  const t = textos.destacada[variante]
  const aviso = variante === "aviso"
  return (
    <Card tono="destacada" className="min-h-[216px] justify-between">
      <IconoCirculo icono={aviso ? HardDrive : CircleCheck} sobre="oscuro" />
      <div className="flex flex-col gap-2" role="status">
        <h2 className="text-2xl leading-[1.25] font-semibold tracking-[-0.01em]">{t.titulo}</h2>
        <p className="line-clamp-2 text-base text-(--destacada-2)">
          {aviso ? textos.destacada.aviso.texto(liberable) : textos.destacada.bien.texto}
        </p>
      </div>
      <Button variant="blanco" className="self-start" onClick={aviso ? onVerQueLiberar : onAnalizar}>
        {t.boton}
        <ArrowRight aria-hidden="true" />
      </Button>
    </Card>
  )
}
