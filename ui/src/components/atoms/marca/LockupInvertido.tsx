import { cn } from "cn"
import { Isotipo } from "./Isotipo"
import { Logotipo } from "./Logotipo"

export function LockupInvertido({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="img"
      aria-label="PenguinOps"
      className={cn("inline-flex items-center gap-2 rounded-2xl bg-[#171717] p-4 text-white", className)}
      {...props}
    >
      <Isotipo />
      <Logotipo />
    </div>
  )
}
