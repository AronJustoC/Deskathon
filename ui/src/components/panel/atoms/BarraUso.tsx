import { cn } from "cn"

/**
 * Indicador compacto de uso para métricas del panel.
 *
 * El nombre se expone a tecnologías de asistencia mediante `aria-label` y el
 * valor mediante la semántica nativa de `progressbar`.
 */
export function BarraUso({
  pct,
  etiqueta,
  atenuada,
  pistaBlanca,
}: {
  pct: number
  etiqueta: string
  atenuada?: boolean
  pistaBlanca?: boolean
}) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={etiqueta}
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full",
        pistaBlanca ? "bg-white dark:bg-[#3F3F46]" : "bg-(--pista)"
      )}
    >
      <div
        className={cn(
          "h-full rounded-full",
          atenuada ? "bg-[#6B7280] dark:bg-[#A1A1AA]" : "bg-primary"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

