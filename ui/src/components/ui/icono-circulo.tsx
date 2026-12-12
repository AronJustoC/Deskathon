import { cn } from "cn"

function IconoCirculo({
  label,
  className,
  ...props
}: React.ComponentProps<"span"> & { label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm [&>svg]:size-5",
        className
      )}
      {...props}
    />
  )
}

export { IconoCirculo }
