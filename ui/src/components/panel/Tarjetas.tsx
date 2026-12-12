import { AppWindow, Cpu, HardDrive, MemoryStick, TriangleAlert, CircleAlert } from "lucide-react"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { BarraSegmentada } from "./atoms/BarraSegmentada"
import { BarraUso } from "./atoms/BarraUso"
import { IconoCirculo } from "./atoms/IconoCirculo"
import { formatoBytes, formatoNumero, type Metrica } from "@/datos/ejemplo"
import { textos } from "@/textos/es"

export { BarraSegmentada } from "./atoms/BarraSegmentada"
export { BarraUso } from "./atoms/BarraUso"
export { IconoCirculo } from "./atoms/IconoCirculo"

const FINO = " "

const iconos = { procesador: Cpu, memoria: MemoryStick, disco: HardDrive, programas: AppWindow } as const

function Bloque({ className }: { className: string }) {
  return <div className={cn("rounded-[6px] bg-[rgb(17_24_39/0.08)] dark:bg-white/10", className)} />
}

export function TarjetaMetrica({
  metrica,
  tono,
  compacta,
  cargando,
  error,
  datoExtra,
  onReintentar,
}: {
  metrica: Metrica
  tono: "blanco" | "lavanda" | "celeste" | "arena"
  compacta?: boolean
  cargando?: boolean
  error?: boolean
  datoExtra?: { nombre: string; bytes: number }
  onReintentar?: () => void
}) {
  const { clave, usado, total, unidad } = metrica
  const titulo = textos.metricas[clave]
  const pct = metrica.pct ?? (total ? (usado / total) * 100 : 0)
  const pctRedondo = Math.round(pct)
  const libre = total ? `${formatoNumero(total - usado)}${FINO}${unidad}` : ""
  const aviso = (clave === "disco" || clave === "memoria") && pct > 85
  const avisoCpu = clave === "procesador" && pct > 90
  const cifra = clave === "programas" ? String(usado) : unidad === "%" ? `${usado}${FINO}%` : `${formatoNumero(usado)}${FINO}${unidad}`

  let linea = ""
  if (clave === "procesador") linea = avisoCpu ? textos.linea.procesadorAlto : textos.linea.procesadorBien
  else if (clave === "programas") linea = textos.linea.programas
  else linea = aviso && clave === "disco" ? textos.linea.discoAviso(pctRedondo, libre) : textos.linea.libres(libre)

  return (
    <Card tono={tono} size={compacta ? "sm" : "default"} className={cn(compacta ? "min-h-40" : "min-h-[216px]")}>
      <div className="flex h-10 items-center justify-between">
        <div className="flex items-center gap-3">
          <IconoCirculo icono={iconos[clave]} sobre={tono === "blanco" ? "blanco" : "tinte"} />
          <h2 className="text-lg leading-[1.35] font-medium">{titulo}</h2>
        </div>
        {!cargando && !error && clave !== "programas" &&
          (aviso || avisoCpu ? (
            <Badge variant="aviso">
              <TriangleAlert aria-hidden="true" />
              {aviso ? textos.badge.casiLleno : textos.badge.muyOcupado}
            </Badge>
          ) : (
            <Badge variant="oscuro">{textos.badge.usado(pctRedondo)}</Badge>
          ))}
      </div>

      {cargando ? (
        <div className="flex flex-col gap-4" aria-hidden="true">
          <div className="flex flex-col gap-1">
            <Bloque className="h-10 w-40" />
            <Bloque className="mt-1 h-3.5 w-[120px]" />
          </div>
          {clave !== "programas" && <Bloque className="h-4 w-full" />}
        </div>
      ) : error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border-2 border-(--riesgo-arriesgado) p-4">
          <div className="flex items-center gap-2 font-semibold">
            <CircleAlert className="size-5 text-(--riesgo-arriesgado)" aria-hidden="true" />
            {textos.error.titulo(titulo.toLowerCase())}
          </div>
          <p className="text-sm text-muted-foreground">{textos.error.ayuda}</p>
          <Button variant="outline" onClick={onReintentar} className="self-start">
            {textos.error.reintentar}
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <p className="flex items-baseline gap-1.5 leading-none">
              <span className="text-[2.5rem] leading-none font-medium tracking-[-0.02em]">{cifra}</span>
              {total && <span className="text-base text-muted-foreground">{`/ ${formatoNumero(total)}${FINO}${unidad}`}</span>}
            </p>
            <p className="text-sm text-muted-foreground">{linea}</p>
            {clave === "programas" && datoExtra && (
              <p className="pt-3 text-sm text-muted-foreground">
                {textos.linea.masMemoria(datoExtra.nombre, formatoBytes(datoExtra.bytes))}
              </p>
            )}
          </div>
          {(clave === "disco" || clave === "memoria") && (
            <BarraSegmentada pct={pct} etiqueta={textos.barra(titulo, pctRedondo)} />
          )}
          {clave === "procesador" && <BarraUso pct={pct} pistaBlanca etiqueta={textos.barra(titulo, pctRedondo)} />}
        </>
      )}
    </Card>
  )
}
