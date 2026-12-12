import { useEffect, useState } from "react"
import { RefreshCw } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Lockup } from "@/components/atoms/marca"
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
        className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:h-20 sm:flex-nowrap sm:px-6 sm:py-0 lg:px-8"
      >
        <Lockup tamano="lg" />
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
                    "flex h-10 items-center rounded-full px-5 text-[15px] font-medium tracking-[-0.01em] outline-none transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--foco)",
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
        <Button variant="secondary" onClick={onAnalizar} aria-label={textos.analizar} className="h-10 rounded-full px-0 sm:px-5 max-sm:size-11">
          <RefreshCw aria-hidden="true" />
          <span className="hidden sm:inline">{textos.analizar}</span>
        </Button>
      </nav>
    </header>
  )
}
