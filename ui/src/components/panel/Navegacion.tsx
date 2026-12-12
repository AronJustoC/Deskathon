import { useEffect, useState } from "react"
import { Layers, RefreshCw } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { textos } from "@/textos/es"

const secciones = ["estado", "liberar", "cuarentena"] as const
type Seccion = (typeof secciones)[number]

export function Navegacion({ enCuarentena, onAnalizar }: { enCuarentena: number; onAnalizar: () => void }) {
  const [activa, setActiva] = useState<Seccion>("estado")

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setActiva(e.target.id as Seccion)
      },
      { rootMargin: "-40% 0px -55% 0px" }
    )
    secciones.forEach((id) => {
      const el = document.getElementById(id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  const ir = (id: Seccion) => (e: React.MouseEvent) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView()
    document.getElementById(`titulo-${id}`)?.focus()
    setActiva(id)
  }

  return (
    <header className="sticky top-0 z-40 bg-background">
      <nav
        aria-label="Zonas de la página"
        className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:h-16 sm:flex-nowrap sm:px-6 sm:py-0 lg:px-8"
      >
        <p className="flex items-center gap-2 text-lg font-semibold">
          <Layers className="size-6" aria-hidden="true" />
          {textos.marca}
        </p>
        <ul className="order-3 flex w-full gap-1 overflow-x-auto rounded-full border border-[color:var(--borde-tarjeta)] bg-card p-1 sm:order-none sm:w-auto">
          {secciones.map((id) => {
            const esta = activa === id
            const texto =
              id === "cuarentena" && enCuarentena > 0
                ? `${textos.nav.cuarentena} (${enCuarentena})`
                : textos.nav[id]
            return (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  onClick={ir(id)}
                  aria-current={esta ? "location" : undefined}
                  className={cn(
                    "flex h-11 items-center rounded-full px-[18px] text-base font-medium transition-colors duration-150 ease-out",
                    esta
                      ? "bg-(--destacada) text-(--destacada-texto)"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {texto}
                </a>
              </li>
            )
          })}
        </ul>
        <Button variant="outline" onClick={onAnalizar} aria-label={textos.analizar} className="px-0 sm:px-5 max-sm:size-11">
          <RefreshCw aria-hidden="true" />
          <span className="hidden sm:inline">{textos.analizar}</span>
        </Button>
      </nav>
    </header>
  )
}
