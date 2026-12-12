import { cn } from "cn"

type Opcion<T extends string> = { valor: T; etiqueta: React.ReactNode }

function Segmentado<T extends string>({
  opciones,
  valor,
  onChange,
  className,
}: {
  opciones: Opcion<T>[]
  valor: T
  onChange: (valor: T) => void
  className?: string
}) {
  return (
    <div className={cn("inline-flex gap-1 rounded-full bg-[#E5E7EB] p-1", className)}>
      {opciones.map((o) => {
        const activa = o.valor === valor
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={activa}
            onClick={() => onChange(o.valor)}
            className={cn(
              "h-11 rounded-full px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activa ? "bg-[#111827] text-white" : "text-[#4B5563]"
            )}
          >
            {o.etiqueta}
          </button>
        )
      })}
    </div>
  )
}

export { Segmentado, type Opcion }
