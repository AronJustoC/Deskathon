import { cn } from "cn"
import { Isotipo } from "./Isotipo"

export function Favicon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-12 items-center justify-center rounded-xl border border-black/6 bg-white text-[#171717]",
        className
      )}
      {...props}
    >
      <Isotipo className="size-8" />
    </span>
  )
}
