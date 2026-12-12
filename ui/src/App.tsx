import { useState } from "react"
import { Cuarentena } from "@/components/panel/Cuarentena"
import { Navegacion } from "@/components/panel/Navegacion"
import { QueOcupa } from "@/components/panel/QueOcupa"
import { Recomendaciones } from "@/components/panel/Recomendaciones"
import { TarjetaDestacada } from "@/components/panel/TarjetaDestacada"
import { TarjetaMetrica } from "@/components/panel/Tarjetas"
import {
  categorias,
  cuarentenaInicial,
  formatoBytes,
  masMemoria,
  metricas,
  ordenarRecomendaciones,
  recomendaciones as recsIniciales,
  seleccionInicial,
  type ElementoCuarentena,
  type Recomendacion,
} from "@/datos/ejemplo"
import { textos } from "@/textos/es"

const porClave = Object.fromEntries(metricas.map((m) => [m.clave, m])) as Record<
  (typeof metricas)[number]["clave"],
  (typeof metricas)[number]
>
const titulo = "scroll-mt-24 text-[1.375rem] leading-[1.3] font-semibold tracking-[-0.01em] outline-none"

export default function App() {
  const [recs, setRecs] = useState<Recomendacion[]>(() => ordenarRecomendaciones(recsIniciales))
  const [cuarentena, setCuarentena] = useState<ElementoCuarentena[]>(cuarentenaInicial)

  const disco = porClave.disco
  const aviso = (disco.usado / (disco.total ?? 1)) * 100 > 85
  const liberable = recs.filter((r) => !r.enCuarentena).reduce((s, r) => s + r.bytes, 0)

  const mover = (ids: string[]) => {
    const movidas = recs.filter((r) => ids.includes(r.id))
    setRecs((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, enCuarentena: true } : r)))
    setCuarentena((c) => [
      ...c,
      ...movidas.map((r) => ({ id: r.id, nombre: r.titulo, fecha: "hoy", bytes: r.bytes })),
    ])
  }
  const restaurar = (id: string) => {
    setCuarentena((c) => c.filter((e) => e.id !== id))
    setRecs((rs) => rs.map((r) => (r.id === id ? { ...r, enCuarentena: false } : r)))
  }
  // Hasta conectar la API no hay medición real que repetir.
  const analizar = () => {}
  const irALiberar = () => {
    document.getElementById("liberar")?.scrollIntoView()
    document.getElementById("titulo-liberar")?.focus()
  }

  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:flex focus:h-11 focus:items-center focus:rounded-full focus:bg-card focus:px-5 focus:font-medium"
      >
        {textos.saltar}
      </a>
      <Navegacion enCuarentena={cuarentena.length} onAnalizar={analizar} />
      <main id="contenido" className="mx-auto max-w-[1120px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        <section id="estado" aria-labelledby="titulo-estado">
          <h1 id="titulo-estado" tabIndex={-1} className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.02em] outline-none">
            {textos.paginaTitulo}
          </h1>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-4 [&>*]:h-full">
              <TarjetaDestacada
                variante={aviso ? "aviso" : "bien"}
                liberable={formatoBytes(liberable)}
                onVerQueLiberar={irALiberar}
                onAnalizar={analizar}
              />
            </div>
            <div className="lg:col-span-4 [&>*]:h-full">
              <TarjetaMetrica metrica={porClave.disco} tono="arena" />
            </div>
            <div className="lg:col-span-4 [&>*]:h-full">
              <TarjetaMetrica metrica={porClave.memoria} tono="celeste" />
            </div>
            <div className="max-sm:order-last sm:col-span-2 lg:col-span-8 [&>*]:h-full">
              <QueOcupa categorias={categorias} />
            </div>
            <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:flex lg:flex-col lg:gap-6">
              <TarjetaMetrica metrica={porClave.procesador} tono="lavanda" compacta />
              <TarjetaMetrica metrica={porClave.programas} tono="blanco" compacta datoExtra={masMemoria} />
            </div>
          </div>
        </section>

        <section id="liberar" aria-labelledby="titulo-liberar" className="mt-16">
          <h2 id="titulo-liberar" tabIndex={-1} className={titulo}>
            {textos.liberar.titulo}
          </h2>
          <div className="mt-6">
            <Recomendaciones recs={recs} seleccionInicial={seleccionInicial} onMover={mover} onAnalizar={analizar} />
          </div>
        </section>

        <section id="cuarentena" aria-labelledby="titulo-cuarentena" className="mt-16">
          <h2 id="titulo-cuarentena" tabIndex={-1} className={titulo}>
            {textos.cuarentena.titulo}
          </h2>
          <div className="mt-6">
            <Cuarentena elementos={cuarentena} onRestaurar={restaurar} />
          </div>
        </section>
      </main>
    </>
  )
}
