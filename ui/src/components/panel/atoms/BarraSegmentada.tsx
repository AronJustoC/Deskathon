import { cn } from "cn"

export interface BarraSegmentadaProps {
  pct: number
  etiqueta: string
}

/**
 * Indicador de uso en diez segmentos.
 * La explicación visible del estado debe acompañarlo fuera de este átomo.
 */
export function BarraSegmentada({ pct, etiqueta }: BarraSegmentadaProps) {
  const llenos = Math.round(pct / 10)

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={etiqueta}
      className="grid grid-cols-10 gap-1"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-4 rounded-[6px]",
            i < llenos
              ? "bg-primary"
              : "border border-[rgb(17_24_39/0.10)] bg-white dark:border-0 dark:bg-[#2A2A2E]"
          )}
        />
      ))}
    </div>
  )
}
