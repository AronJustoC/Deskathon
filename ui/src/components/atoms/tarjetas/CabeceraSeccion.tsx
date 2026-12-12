export interface CabeceraSeccionProps {
  numero: number
  titulo: string
  detalle?: string
}

export function CabeceraSeccion({ numero, titulo, detalle }: CabeceraSeccionProps) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-(--destacada) text-sm font-semibold text-white">
        {numero}
      </span>
      <h2 className="text-lg font-semibold text-[#111827]">{titulo}</h2>
      {detalle ? <span className="text-sm text-[#4B5563]">{detalle}</span> : null}
    </div>
  )
}
