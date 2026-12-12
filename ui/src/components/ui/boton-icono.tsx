import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const botonIconoVariants = cva(
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring [&>svg]:size-5",
  {
    variants: {
      variant: {
        blanco: "bg-white text-[#111827] shadow-sm hover:bg-(--tinte-arena)",
      },
    },
    defaultVariants: { variant: "blanco" },
  }
)

function BotonIcono({
  className,
  variant,
  ...props
}: Omit<React.ComponentProps<"button">, "aria-label"> &
  VariantProps<typeof botonIconoVariants> & { "aria-label": string }) {
  return (
    <button type="button" className={cn(botonIconoVariants({ variant }), className)} {...props} />
  )
}

export { BotonIcono, botonIconoVariants }
