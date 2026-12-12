import { ArchiveRestore } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { formatoBytes, type ElementoCuarentena } from "@/datos/ejemplo"
import { textos } from "@/textos/es"
import { IconoCirculo } from "./Tarjetas"

export function Cuarentena({
  elementos,
  onRestaurar,
}: {
  elementos: ElementoCuarentena[]
  onRestaurar: (id: string) => void
}) {
  const total = elementos.reduce((s, e) => s + e.bytes, 0)
  return (
    <Card tono="blanco">
      <div className="flex h-10 items-center gap-3">
        <IconoCirculo icono={ArchiveRestore} sobre="blanco" />
        <p className="text-lg font-medium">{textos.cuarentena.explicacion}</p>
      </div>
      {elementos.length === 0 ? (
        <p className="text-base">{textos.cuarentena.vacio}</p>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <p className="flex items-baseline leading-none">
              <span className="text-[2.5rem] leading-none font-medium tracking-[-0.02em]">{formatoBytes(total)}</span>
              <span className="text-base text-muted-foreground">{textos.cuarentena.elementos(elementos.length)}</span>
            </p>
            <p className="text-sm text-muted-foreground">{textos.cuarentena.devolver}</p>
          </div>
          <ul className="flex flex-col gap-1">
            {elementos.map((e) => (
              <li
                key={e.id}
                className="flex min-h-[72px] flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl px-4 py-3 hover:bg-[#F9FAFB] dark:hover:bg-[#2A2A2E]"
              >
                <div>
                  <p className="text-base font-medium">{e.nombre}</p>
                  <p className="text-sm text-muted-foreground">{e.fecha}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="min-w-20 text-base font-semibold sm:text-right">{formatoBytes(e.bytes)}</span>
                  <Button variant="outline" aria-label={textos.cuarentena.restaurarDe(e.nombre)} onClick={() => onRestaurar(e.id)}>
                    {textos.cuarentena.restaurar}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}
