import { cn } from "cn"
import { Isotipo } from "./Isotipo"
import { Logotipo } from "./Logotipo"

export function Lockup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="img"
      aria-label="Companion"
      className={cn("inline-flex items-center gap-2 text-[#171717]", className)}
      {...props}
    >
      <Isotipo />
      <Logotipo />
    </div>
  )
}
