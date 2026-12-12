import { useCallback, useEffect, useState } from "react";
import {
  ErrorApi,
  ErrorRed,
  mensajeDeError,
  obtenerCuarentena,
  obtenerSnapshot,
} from "@/api/cliente";
import { useStream } from "@/api/useStream";
import type { ApplySalida, QuarantineSalida } from "@/contrato/api_v1";
import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { textos } from "@/textos/es";
import { Cuarentena } from "@/zonas/Cuarentena";
import { Dashboard } from "@/zonas/Dashboard";
import { DialogoAprobacion } from "@/zonas/DialogoAprobacion";
import { Recomendaciones } from "@/zonas/Recomendaciones";

export default function App() {
  const [informe, setInforme] = useState<ReportV1 | null>(null);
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
          <h1 className="text-2xl font-semibold">{textos.errores.sesion}</h1>
          <p>{textos.sesion.caducada}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6 md:p-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Deskathon</h1>
        <p className="text-muted-foreground">Panel del companion</p>
      </header>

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
          />

          {cambioCuarentena && (
            <p role="status" aria-live="polite">
              {`${textos.aprobacion.antes_despues}: ${cambioCuarentena}`}
            </p>
          )}

          <Recomendaciones
            recomendaciones={informe.recomendaciones ?? []}
            noDisponible={informe.no_disponible}
            onMover={abrirAprobacion}
          />

          <Cuarentena
            datos={cuarentena}
            onRestaurado={() => void actualizarTrasCambio()}
          />
        </>
      )}

      <DialogoAprobacion
        ids={idsAprobados}
        abierto={dialogoAbierto}
        onCerrar={() => setDialogoAbierto(false)}
        onAplicado={(salida) => void alAplicado(salida)}
      />
    </main>
  );
}
