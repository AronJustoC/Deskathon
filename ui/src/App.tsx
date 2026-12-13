import { Brain, Pulse, ShieldCheck, Sparkle } from "@phosphor-icons/react";

import { useCallback, useEffect, useState } from "react";
import {
  ErrorApi,
  ErrorRed,
  mensajeDeError,
  obtenerCuarentena,
  obtenerSnapshot,
} from "@/api/cliente";
import { useStream } from "@/api/useStream";
import { Logo } from "@/componentes/Logo";
import { ZonaCabecera } from "@/componentes/ZonaCabecera";
import type { ApplySalida, QuarantineSalida } from "@/contrato/api_v1";
import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import type { Recurso } from "@/lib/recursos";
import { cn } from "@/lib/utils";
import { textos } from "@/textos/es";
import { Cuarentena } from "@/zonas/Cuarentena";
import { Dashboard } from "@/zonas/Dashboard";
import { DialogoAprobacion } from "@/zonas/DialogoAprobacion";
import { LiberacionProcesos } from "@/zonas/LiberacionProcesos";
import { Recomendaciones } from "@/zonas/Recomendaciones";

const TARJETA_ZONA =
  "rounded-[28px] bg-white p-7 shadow-[0_2px_16px_rgb(90_60_30/0.06)]";

// Textos de la navegación y zonas: viven aquí porque son propios de la estructura.
const etZonas = {
  cuarentena_desc: "Archivos movidos que puedes restaurar.",
} as const;

// Cabecera de la sección de acciones: cambia con el recurso elegido.
const LIBERAR_POR_RECURSO: Record<Recurso, { titulo: string; desc: string }> = {
  disco: {
    titulo: textos.nav.liberar,
    desc: "Recomendaciones para mover archivos a cuarentena.",
  },
  ram: {
    titulo: "Liberar memoria",
    desc: "Procesos que más memoria usan. Ajusta su prioridad; nunca se cierran.",
  },
  cpu: {
    titulo: "Reducir carga",
    desc: "Procesos que más CPU usan. Ajusta su prioridad; nunca se cierran.",
  },
};

const ENLACES = [
  { id: "estado", texto: textos.nav.estado, icono: Pulse },
  { id: "recomendaciones", texto: textos.nav.liberar, icono: Sparkle },
  { id: "cuarentena", texto: textos.nav.cuarentena, icono: ShieldCheck },
  { id: "analisis-ia", texto: textos.nav.analisis, icono: Brain },
] as const;

export default function App() {
  const [informe, setInforme] = useState<ReportV1 | null>(null);
  const [recurso, setRecurso] = useState<Recurso>("ram");
  const [cuarentena, setCuarentena] = useState<QuarantineSalida | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [puedeReintentar, setPuedeReintentar] = useState(false);
  const [sesionCaducada, setSesionCaducada] = useState(false);
  const [analizando, setAnalizando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [idsAprobados, setIdsAprobados] = useState<string[]>([]);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [cambioCuarentena, setCambioCuarentena] = useState<string | null>(null);
  const [historial, setHistorial] = useState<ReportV1[]>([]);
  const [seccionActiva, setSeccionActiva] = useState("estado");

  // Marca en la barra lateral la sección que está en pantalla.
  useEffect(() => {
    if (!informe || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(
      (entradas) => {
        const visible = entradas
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        if (visible) setSeccionActiva(visible.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    for (const { id } of ENLACES) {
      const el = document.getElementById(id);
      if (el) observador.observe(el);
    }
    return () => observador.disconnect();
  }, [informe]);

  const guardarError = useCallback((e: unknown) => {
    if (e instanceof ErrorApi && e.codigo === "sesion") {
      setSesionCaducada(true);
      setError(null);
      setPuedeReintentar(false);
      return;
    }
    setError(mensajeDeError(e));
    setPuedeReintentar(e instanceof ErrorRed);
  }, []);

  const recargar = useCallback(async (): Promise<QuarantineSalida | null> => {
    setCargando(true);
    setError(null);
    setPuedeReintentar(false);
    try {
      const [nuevoInforme, nuevaCuarentena] = await Promise.all([
        obtenerSnapshot(),
        obtenerCuarentena(),
      ]);
      setInforme(nuevoInforme);
      setCuarentena(nuevaCuarentena);
      setSesionCaducada(false);
      return nuevaCuarentena;
    } catch (e) {
      guardarError(e);
      return null;
    } finally {
      setCargando(false);
    }
  }, [guardarError]);

  const { vivo } = useStream({
    alVolver: async () => {
      await recargar();
    },
  });

  useEffect(() => {
    if (!vivo) return;
    setHistorial((actual) => {
      if (actual.at(-1)?.report_id === vivo.report_id) return actual;
      return [...actual, vivo].slice(-60);
    });
  }, [vivo]);

  async function analizar() {
    setAnalizando(true);
    setError(null);
    setPuedeReintentar(false);
    try {
      setInforme(await obtenerSnapshot());
    } catch (e) {
      guardarError(e);
    } finally {
      setAnalizando(false);
    }
  }

  function abrirAprobacion(ids: string[]) {
    setIdsAprobados(ids);
    setDialogoAbierto(true);
  }

  async function actualizarTrasCambio() {
    const antes = cuarentena?.bytes_en_cuarentena ?? null;
    const actualizado = await recargar();
    const despues = actualizado?.bytes_en_cuarentena ?? null;
    setCambioCuarentena(`${formatoBytes(antes)} → ${formatoBytes(despues)}`);
  }

  async function alAplicado(_salida: ApplySalida) {
    await actualizarTrasCambio();
  }

  if (sesionCaducada) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center p-8">
        <section className="space-y-2 text-center" role="alert">
          <p className="flex items-center justify-center gap-2 text-[17px] font-semibold">
            <Logo tamano={48} />
            {textos.marca}
          </p>
          <h1 className="text-2xl font-semibold">{textos.errores.sesion}</h1>
          <p>{textos.sesion.caducada}</p>
        </section>
      </main>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1200px] gap-8 px-6 py-8 pb-16 text-[#1d1d1f] md:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="space-y-6 md:sticky md:top-8 md:self-start">
        <div className="flex items-center gap-3 px-2">
          <Logo tamano={34} />
          <h1 className="font-semibold text-[17px] tracking-[-0.02em]">
            {textos.marca}
          </h1>
        </div>
        <nav aria-label={textos.nav.aria}>
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {ENLACES.map((e) => {
              const activo = seccionActiva === e.id;
              return (
                <li key={e.id}>
                  <a
                    href={`#${e.id}`}
                    aria-current={activo ? "page" : undefined}
                    className={cn(
                      "inline-flex h-10 items-center gap-3 whitespace-nowrap rounded-full px-4 font-medium text-[15px] transition-colors duration-150 ease-out",
                      activo
                        ? "bg-[#111827] text-white"
                        : "text-[#4B4B5E] hover:bg-white hover:text-[#1F1F2E]",
                    )}
                  >
                    <e.icono aria-hidden="true" className="size-4" />
                    {e.texto}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <main className="min-w-0 space-y-12">
        {error && (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p>{error}</p>
            {puedeReintentar && (
              <button
                type="button"
                className="underline"
                onClick={() => void recargar()}
              >
                {textos.comun.reintentar}
              </button>
            )}
          </div>
        )}

        {cargando && !informe && (
          <p role="status">Cargando el estado del equipo…</p>
        )}

        {informe && (
          <>
            <Dashboard
              informe={vivo ?? informe}
              historial={historial}
              onAnalizar={() => void analizar()}
              analizando={analizando}
              enVivo={vivo !== null}
              recurso={recurso}
              onElegirRecurso={setRecurso}
            />

            {cambioCuarentena && (
              <p role="status" aria-live="polite">
                {`${textos.aprobacion.antes_despues}: ${cambioCuarentena}`}
              </p>
            )}

            <section
              id="recomendaciones"
              aria-labelledby="zona-liberar"
              className="space-y-5"
            >
              <ZonaCabecera
                id="zona-liberar"
                icono={Sparkle}
                titulo={LIBERAR_POR_RECURSO[recurso].titulo}
                descripcion={LIBERAR_POR_RECURSO[recurso].desc}
              />
              <div className={TARJETA_ZONA}>
                {recurso === "disco" ? (
                  <Recomendaciones
                    recurso={recurso}
                    recomendaciones={informe.recomendaciones ?? []}
                    sistema={informe.recomendaciones_sistema}
                    noDisponible={informe.no_disponible}
                    onMover={abrirAprobacion}
                  />
                ) : (
                  <LiberacionProcesos key={recurso} recurso={recurso} />
                )}
              </div>
            </section>

            <section
              id="cuarentena"
              aria-labelledby="zona-cuarentena"
              className="space-y-5"
            >
              <ZonaCabecera
                id="zona-cuarentena"
                icono={ShieldCheck}
                titulo={textos.nav.cuarentena}
                descripcion={etZonas.cuarentena_desc}
              />
              <div className={TARJETA_ZONA}>
                <Cuarentena
                  datos={cuarentena}
                  onCambio={() => void actualizarTrasCambio()}
                />
              </div>
            </section>
          </>
        )}

        <DialogoAprobacion
          ids={idsAprobados}
          abierto={dialogoAbierto}
          onCerrar={() => setDialogoAbierto(false)}
          onAplicado={(salida) => void alAplicado(salida)}
        />
      </main>
    </div>
  );
}
