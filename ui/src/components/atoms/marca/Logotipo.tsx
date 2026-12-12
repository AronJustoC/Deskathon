import { cn } from "cn"

export interface LogotipoProps extends React.ComponentProps<"span"> {
  tamano?: "sm" | "lg"
}

export function Logotipo({ tamano = "sm", className, ...props }: LogotipoProps) {
  return (
    <span
      className={cn(
        "font-sans font-[650] leading-none tracking-[-0.035em]",
        tamano === "sm" ? "text-[16px]" : "text-[22px]",
        className
      )}
      {...props}
    >
      PenguinOps
    </span>
  )
}
