import { cn } from "cn"

function BarraProgreso({
  valor,
  color = "#111827",
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { valor: number; color?: string }) {
  const v = Math.min(100, Math.max(0, valor))
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-(--pista)", className)}
      {...props}
    >
      <div className="h-full rounded-full" style={{ width: `${v}%`, backgroundColor: color }} />
    </div>
  )
}

export { BarraProgreso }
