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
import { Logo } from "@/componentes/Logo";
import type { ApplySalida, QuarantineSalida } from "@/contrato/api_v1";
import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { guardarRecurso, type Recurso, recursoGuardado } from "@/lib/recursos";
import { cn } from "@/lib/utils";
import { PaginaEstado } from "@/paginas/PaginaEstado";
import { PaginaLiberar } from "@/paginas/PaginaLiberar";
import { textos } from "@/textos/es";
import { DialogoAprobacion } from "@/zonas/DialogoAprobacion";

const ENLACES = [
  { id: "estado", ruta: "/estado", texto: textos.nav.estado, icono: Pulse },
  {
    id: "liberar",
    ruta: "/liberar",
    texto: textos.nav.liberar,
    icono: Sparkle,
  },
] as const;

type Pagina = (typeof ENLACES)[number]["id"];

// Rutas antiguas que ahora son la misma página: se normalizan con replaceState.
const RUTAS_ANTIGUAS: Record<string, Pagina> = { "/analisis": "liberar" };

// Página de la ruta actual (sin "/" final); una ruta desconocida cae en Estado.
function paginaDeRuta(): Pagina {
  const ruta = window.location.pathname.replace(/\/+$/, "");
  return (
    ENLACES.find((e) => e.ruta === ruta)?.id ?? RUTAS_ANTIGUAS[ruta] ?? "estado"
  );
}

export default function App() {
  const [informe, setInforme] = useState<ReportV1 | null>(null);
  // Un solo recurso para Estado y Analizar y liberar; se recuerda durante la sesión.
  const [recurso, setRecurso] = useState<Recurso>(recursoGuardado);
  const elegirRecurso = useCallback((r: Recurso) => {
    setRecurso(r);
    guardarRecurso(r);
  }, []);
  const [cuarentena, setCuarentena] = useState<QuarantineSalida | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [puedeReintentar, setPuedeReintentar] = useState(false);
  const [sesionCaducada, setSesionCaducada] = useState(false);
  const [reconectando, setReconectando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [idsAprobados, setIdsAprobados] = useState<string[]>([]);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [cambioCuarentena, setCambioCuarentena] = useState<string | null>(null);
  const [historial, setHistorial] = useState<ReportV1[]>([]);
  const [pagina, setPagina] = useState<Pagina>(paginaDeRuta);

  // Los enlaces hacen pushState; atrás/adelante dispara popstate.
  useEffect(() => {
    const alCambiar = () => setPagina(paginaDeRuta());
    window.addEventListener("popstate", alCambiar);
    return () => window.removeEventListener("popstate", alCambiar);
  }, []);

  // "/" y rutas desconocidas se normalizan a la URL real de la página.
  useEffect(() => {
    const ruta = ENLACES.find((e) => e.id === pagina)?.ruta;
    if (ruta && window.location.pathname !== ruta)
      window.history.replaceState(null, "", ruta);
  }, [pagina]);

  // Todo enlace interno a una página (barra lateral o "Ver detalle") navega sin recargar.
  useEffect(() => {
    const alClic = (e: globalThis.MouseEvent) => {
      // Ctrl/Cmd/Mayús/botón central abren pestaña: que lo haga el navegador.
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest("a[href^='/']");
      const destino = ENLACES.find((x) => x.ruta === a?.getAttribute("href"));
      if (!destino) return;
      e.preventDefault();
      if (window.location.pathname !== destino.ruta)
        window.history.pushState(null, "", destino.ruta);
      setPagina(destino.id);
    };
    document.addEventListener("click", alClic);
    return () => document.removeEventListener("click", alClic);
  }, []);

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

  async function reconectar() {
    setReconectando(true);
    setError(null);
    setPuedeReintentar(false);
    try {
      setInforme(await obtenerSnapshot());
    } catch (e) {
      guardarError(e);
    } finally {
      setReconectando(false);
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
              const activo = pagina === e.id;
              return (
                <li key={e.id}>
                  <a
                    href={e.ruta}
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

        {informe && pagina === "estado" && (
          <PaginaEstado
            informe={vivo ?? informe}
            historial={historial}
            onReconectar={() => void reconectar()}
            reconectando={reconectando}
            enVivo={vivo !== null}
            recurso={recurso}
            onElegirRecurso={elegirRecurso}
          />
        )}

        {informe && pagina === "liberar" && (
          <PaginaLiberar
            informe={informe}
            recurso={recurso}
            onElegirRecurso={elegirRecurso}
            cuarentena={cuarentena}
            cambioCuarentena={cambioCuarentena}
            onMover={abrirAprobacion}
            onCambioCuarentena={() => void actualizarTrasCambio()}
          />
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
