import { cn } from "cn"

function Pestana({
  activa,
  className,
  ...props
}: React.ComponentProps<"button"> & { activa?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={activa}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring [&>svg]:size-5",
        activa ? "bg-[#111827] text-white" : "text-[#4B5563] hover:bg-(--tinte-arena)",
        className
      )}
      {...props}
    />
  )
}

export { Pestana }
