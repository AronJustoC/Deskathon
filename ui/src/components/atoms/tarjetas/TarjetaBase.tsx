import type { ReactNode } from "react"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export interface TarjetaBaseProps {
  titulo: string
  children: ReactNode
  accion?: ReactNode
}

export function TarjetaBase({ titulo, children, accion }: TarjetaBaseProps) {
  return (
    <Card className="gap-4 border-0 p-6 text-[#111827]">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{titulo}</CardTitle>
        {accion ? <CardAction>{accion}</CardAction> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
