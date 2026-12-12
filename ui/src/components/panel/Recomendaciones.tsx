import { useRef, useState } from "react"
import { Archive, ChevronRight, ListChecks, OctagonAlert, ShieldCheck, TriangleAlert } from "lucide-react"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatoBytes, type Recomendacion, type Riesgo } from "@/datos/ejemplo"
import { textos } from "@/textos/es"
import { IconoCirculo } from "./Tarjetas"

const chip = {
  bajo: { variant: "seguro", Icono: ShieldCheck },
  medio: { variant: "revisar", Icono: TriangleAlert },
  alto: { variant: "arriesgado", Icono: OctagonAlert },
} as const

function ChipRiesgo({ riesgo }: { riesgo: Riesgo }) {
  const { variant, Icono } = chip[riesgo]
  return (
    <Badge variant={variant}>
      <Icono aria-hidden="true" />
      {textos.liberar.riesgo[riesgo]}
    </Badge>
  )
}

export function Recomendaciones({
  recs,
  seleccionInicial,
  onMover,
  onAnalizar,
}: {
  recs: Recomendacion[] // ya ordenadas por riesgo y tamaño
  seleccionInicial: string[]
  onMover: (ids: string[]) => void
  onAnalizar: () => void
}) {
  const [sel, setSel] = useState(() => new Set(seleccionInicial))
  const [abierto, setAbierto] = useState(false)
  const [detalle, setDetalle] = useState<string | null>(null)
  const cancelar = useRef<HTMLButtonElement>(null)

  const elegibles = recs.filter((r) => !r.enCuarentena)
  const marcadas = elegibles.filter((r) => sel.has(r.id))
  const bytes = marcadas.reduce((s, r) => s + r.bytes, 0)
  const vacio = marcadas.length === 0

  const alternar = (id: string) =>
    setSel((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const confirmar = () => {
    onMover(marcadas.map((r) => r.id))
    setSel(new Set())
    setAbierto(false)
  }

  return (
    <Card tono="blanco">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <IconoCirculo icono={ListChecks} sobre="blanco" />
          <p className="text-lg font-medium">{textos.liberar.seleccion(marcadas.length, formatoBytes(bytes))}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {vacio && <span className="text-sm text-muted-foreground">{textos.liberar.ayuda}</span>}
          <Button aria-disabled={vacio} onClick={() => !vacio && setAbierto(true)}>
            {textos.liberar.mover}
          </Button>
        </div>
      </div>

      {elegibles.length === 0 && recs.length === 0 ? null : (
        <ul className="flex flex-col gap-1">
          {recs.map((r) => {
            const marcada = sel.has(r.id) && !r.enCuarentena
            const abiertoDetalle = detalle === r.id
            return (
              <li key={r.id}>
                <div
                  className={cn(
                    "grid min-h-[72px] grid-cols-[44px_1fr] items-center gap-x-4 gap-y-1 rounded-xl px-4 py-3 transition-colors duration-150 ease-out sm:grid-cols-[44px_1fr_auto_auto_auto]",
                    marcada
                      ? "bg-[#EFF4FF] [box-shadow:inset_0_0_0_1px_var(--acento)] dark:bg-[#1E2A44]"
                      : "hover:bg-[#F9FAFB] dark:hover:bg-[#2A2A2E]"
                  )}
                >
                  <label className="flex size-11 items-center justify-center">
                    <input
                      type="checkbox"
                      className="size-6 accent-[#1D4ED8] dark:accent-[#7AA2FF]"
                      checked={marcada}
                      disabled={r.enCuarentena}
                      onChange={() => alternar(r.id)}
                      aria-label={r.titulo}
                    />
                  </label>
                  <div className={cn(r.enCuarentena && "text-muted-foreground")}>
                    <p className="text-base font-medium">{r.titulo}</p>
                    <p className="text-sm text-muted-foreground">
                      {r.riesgo === "alto" && !r.enCuarentena ? textos.liberar.revisaAntes : r.consecuencia}
                    </p>
                  </div>
                  <div className="col-start-2 flex flex-wrap items-center gap-3 sm:contents">
                    {r.enCuarentena ? (
                      <Badge variant="oscuro" className="bg-transparent text-muted-foreground">
                        <Archive aria-hidden="true" />
                        {textos.liberar.yaEnCuarentena}
                      </Badge>
                    ) : (
                      <ChipRiesgo riesgo={r.riesgo} />
                    )}
                    <span className="min-w-20 text-base font-semibold sm:text-right">{formatoBytes(r.bytes)}</span>
                    <Button
                      variant="ghost"
                      aria-expanded={abiertoDetalle}
                      aria-label={textos.liberar.verDetalleDe(r.titulo)}
                      onClick={() => setDetalle(abiertoDetalle ? null : r.id)}
                    >
                      {textos.liberar.verDetalle}
                      <ChevronRight aria-hidden="true" />
                    </Button>
                  </div>
                  {abiertoDetalle && (
                    <p className="col-start-2 max-w-prose text-sm text-muted-foreground sm:col-span-4">{r.detalle}</p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {elegibles.length === 0 && (
        <div className="flex flex-col items-start gap-3">
          <IconoCirculo icono={ListChecks} sobre="blanco" />
          <p className="text-base">{textos.liberar.vacio}</p>
          <Button variant="outline" onClick={onAnalizar}>
            {textos.liberar.analizarDeNuevo}
          </Button>
        </div>
      )}

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent showCloseButton={false} initialFocus={cancelar} className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{textos.dialogo.titulo}</DialogTitle>
            <DialogDescription>{textos.dialogo.resumen(marcadas.length, formatoBytes(bytes))}</DialogDescription>
          </DialogHeader>
          <ul className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto">
            {marcadas.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-base">
                <div>
                  <p className="font-medium">{r.titulo}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatoBytes(r.bytes)} · {textos.dialogo.destino}
                  </p>
                </div>
                <ChipRiesgo riesgo={r.riesgo} />
              </li>
            ))}
          </ul>
          <p className="text-base">{textos.dialogo.nota}</p>
          <DialogFooter>
            <Button ref={cancelar} variant="outline" onClick={() => setAbierto(false)}>
              {textos.dialogo.cancelar}
            </Button>
            <Button onClick={confirmar}>{textos.dialogo.confirmar}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
