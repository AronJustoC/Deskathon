import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const badgeVariants = cva(
  "inline-flex h-7 w-fit shrink-0 items-center justify-center gap-1.5 rounded-full border border-transparent px-3 text-sm font-medium whitespace-nowrap tabular-nums [&>svg]:pointer-events-none [&>svg]:size-4",
  {
    variants: {
      variant: {
        oscuro: "bg-(--destacada) text-(--destacada-texto)",
        aviso:
          "border-(--riesgo-revisar) bg-(--riesgo-revisar-bg) px-2.5 font-semibold text-(--riesgo-revisar)",
        seguro:
          "border-(--riesgo-seguro) bg-(--riesgo-seguro-bg) px-2.5 font-semibold text-(--riesgo-seguro)",
        revisar:
          "border-(--riesgo-revisar) bg-(--riesgo-revisar-bg) px-2.5 font-semibold text-(--riesgo-revisar)",
        bien: "border-(--riesgo-seguro) bg-(--riesgo-seguro-bg) px-2.5 font-semibold text-(--riesgo-seguro)",
        atencion:
          "border-(--riesgo-revisar) bg-(--riesgo-revisar-bg) px-2.5 font-semibold text-(--riesgo-revisar)",
        critico:
          "border-(--riesgo-arriesgado) bg-(--riesgo-arriesgado-bg) px-2.5 font-semibold text-(--riesgo-arriesgado)",
        arriesgado:
          "border-(--riesgo-arriesgado) bg-(--riesgo-arriesgado-bg) px-2.5 font-semibold text-(--riesgo-arriesgado)",
      },
    },
    defaultVariants: {
      variant: "oscuro",
    },
  }
)

function Badge({
  className,
  variant = "oscuro",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
