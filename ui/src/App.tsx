import { Pulse, Sparkle } from "@phosphor-icons/react";

import { useCallback, useEffect, useState } from "react";
import {
  ErrorApi,
  ErrorRed,
  mensajeDeError,
  obtenerCuarentena,
  obtenerSnapshot,
} from "@/api/cliente";
import { useStream } from "@/api/useStream";
import { Pastillas, TARJETA_ZONA } from "@/componentes/controles";
import { Logo } from "@/componentes/Logo";
import { ZonaCabecera } from "@/componentes/ZonaCabecera";
import type { ApplySalida, QuarantineSalida } from "@/contrato/api_v1";
import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import {
  guardarRecurso,
  type Recurso,
  recursoGuardado,
  tieneModulo,
} from "@/lib/recursos";
import { cn } from "@/lib/utils";
import { textos } from "@/textos/es";
import { CuarentenaDisco } from "@/zonas/CuarentenaDisco";
import { Dashboard } from "@/zonas/Dashboard";
import { DialogoAprobacion } from "@/zonas/DialogoAprobacion";
import { LiberacionProcesos } from "@/zonas/LiberacionProcesos";
import { Recomendaciones } from "@/zonas/Recomendaciones";

// Cabecera de Liberar: cambia con el recurso elegido.
const TITULO_LIBERAR: Record<Recurso, string> = {
  disco: textos.liberar.titulo_disco,
  ram: textos.liberacion.titulo_ram,
  cpu: textos.liberacion.titulo_cpu,
};

const OPCIONES_RECURSO = (["disco", "ram", "cpu"] as const).map((valor) => ({
  valor,
  texto: textos.liberar.recurso[valor],
}));

const ENLACES = [
  { id: "estado", texto: textos.nav.estado, icono: Pulse },
  { id: "liberar", texto: textos.nav.liberar, icono: Sparkle },
] as const;

export default function App() {
  const [informe, setInforme] = useState<ReportV1 | null>(null);
  // Un solo recurso para Estado y Liberar; se recuerda durante la sesión.
  const [recurso, setRecurso] = useState<Recurso>(recursoGuardado);
  const elegirRecurso = useCallback((r: Recurso) => {
    setRecurso(r);
    guardarRecurso(r);
  }, []);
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
              onElegirRecurso={elegirRecurso}
            />

            <section
              id="liberar"
              aria-labelledby="zona-liberar"
              className="space-y-5"
            >
              <Pastillas
                etiqueta={textos.liberar.selector}
                opciones={OPCIONES_RECURSO}
                valor={recurso}
                onElegir={elegirRecurso}
              />
              <ZonaCabecera
                id="zona-liberar"
                icono={Sparkle}
                titulo={TITULO_LIBERAR[recurso]}
                descripcion={textos.liberar.desc[recurso]}
              />
              <div className={TARJETA_ZONA}>
                {tieneModulo(recurso, "recomendaciones") && (
                  <Recomendaciones
                    recurso={recurso}
                    recomendaciones={informe.recomendaciones ?? []}
                    sistema={informe.recomendaciones_sistema}
                    noDisponible={informe.no_disponible}
                    onMover={abrirAprobacion}
                  />
                )}
                {tieneModulo(recurso, "procesos") && (
                  // El mapa de recursos solo da "procesos" a ram y cpu.
                  <LiberacionProcesos
                    key={recurso}
                    recurso={recurso as "ram" | "cpu"}
                  />
                )}
              </div>

              {tieneModulo(recurso, "cuarentena") && (
                <CuarentenaDisco
                  datos={cuarentena}
                  cambio={cambioCuarentena}
                  onCambio={() => void actualizarTrasCambio()}
                />
              )}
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
