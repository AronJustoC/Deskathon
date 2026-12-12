import { cn } from "cn"
import { Isotipo } from "./Isotipo"
import { Logotipo } from "./Logotipo"

export function Lockup({
  tamano = "sm",
  className,
  ...props
}: React.ComponentProps<"div"> & { tamano?: "sm" | "lg" }) {
  return (
    <div
      role="img"
      aria-label="PenguinOps"
      className={cn(
        "inline-flex items-center text-[#171717]",
        tamano === "sm" ? "gap-2" : "gap-3",
        className
      )}
      {...props}
    >
      <Isotipo tamano={tamano} />
      <Logotipo tamano={tamano} />
    </div>
  )
}
