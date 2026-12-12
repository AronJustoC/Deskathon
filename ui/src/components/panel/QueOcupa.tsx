import { FolderOpen } from "lucide-react"
import { Card } from "@/components/ui/card"
import { formatoBytes, type Categoria } from "@/datos/ejemplo"
import { textos } from "@/textos/es"
import { BarraUso, IconoCirculo } from "./Tarjetas"

export function QueOcupa({ categorias }: { categorias: Categoria[] }) {
  const filas = [...categorias].sort((a, b) => b.bytes - a.bytes).slice(0, 6)
  const total = categorias.reduce((s, c) => s + c.bytes, 0)
  return (
    <Card tono="blanco" className="min-h-[344px]">
      <div className="flex h-10 items-center gap-3">
        <IconoCirculo icono={FolderOpen} sobre="blanco" />
        <h2 className="text-lg leading-[1.35] font-medium">{textos.queOcupa.titulo}</h2>
      </div>
      <ul className="flex flex-col gap-4">
        {filas.map((c, i) => {
          const pct = Math.round((c.bytes / total) * 100)
          return (
            <li key={c.nombre} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span>{c.nombre}</span>
                <span className="font-semibold">{formatoBytes(c.bytes)}</span>
              </div>
              <BarraUso pct={pct} atenuada={i > 0} etiqueta={textos.queOcupa.barra(c.nombre, pct)} />
            </li>
          )
        })}
      </ul>
      <table className="sr-only">
        <caption>{textos.queOcupa.tabla}</caption>
        <thead>
          <tr>
            <th>{textos.queOcupa.categoria}</th>
            <th>{textos.queOcupa.tamano}</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((c) => (
            <tr key={c.nombre}>
              <td>{c.nombre}</td>
              <td>{formatoBytes(c.bytes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
