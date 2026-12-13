import { useEffect, useRef, useState } from "react";
import {
  analizarLiberacion,
  cerrarProceso,
  ErrorApi,
  type Harness,
  mensajeDeError,
  obtenerAuditoria,
  obtenerHarnesses,
  reniceLiberacion,
} from "@/api/cliente";
import { Button } from "@/componentes/ui/button";
import type {
  AnalisisLiberacionV1,
  AnalisisProceso,
  AuditoriaSalida,
} from "@/contrato/liberacion_v1";
import { textos } from "@/textos/es";

const t = textos.liberacion;

type Recurso = "cpu" | "ram";

type Fase = "libre" | "consentir" | "analizando" | "listo" | "error";

type Cierre =
  { pid: number; paso: 1 } | { pid: number; paso: 2; casilla: boolean };

type Resultado = { tipo: "ok" | "error"; mensaje: string };

const RIESGO: Record<AnalisisProceso["riesgo"], string> = {
  bajo: t.riesgo_bajo,
  medio: t.riesgo_medio,
  alto: t.riesgo_alto,
};

const BOTON_PRIMARIO =
  "h-11 rounded-full bg-[#1C1C22] px-6 text-[15px] font-medium text-white hover:bg-[#33333D] disabled:opacity-50";
const BOTON_SECUNDARIO =
  "h-11 rounded-full bg-[#F5F0E8] px-6 text-[15px] font-medium text-[#1F1F2E] hover:bg-[#EDE6DA] disabled:opacity-50";

function Riesgo({ valor }: { valor: AnalisisProceso["riesgo"] }) {
  const tono =
    valor === "alto"
      ? "bg-[#C2410C] text-white"
      : "bg-[#FF6B3D]/12 text-[#C2410C]";
  return (
    <span
      className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-medium ${tono}`}
    >
      {t.riesgo}: {RIESGO[valor]}
    </span>
  );
}

function Dependientes({ lista }: { lista: AnalisisProceso["dependientes"] }) {
  if (lista === null)
    return (
      <p className="text-[15px] text-[#6B6B80]">
        {t.dependientes_no_verificable}
      </p>
    );
  if (lista.length === 0)
    return (
      <p className="text-[15px] text-[#6B6B80]">{t.dependientes_ninguno}</p>
    );
  return (
    <ul className="space-y-1 text-[15px]">
      {lista.map((d) => (
        <li key={`${d.pid}-${d.relacion}`}>
          {d.nombre} (PID {d.pid}) ·{" "}
          {d.relacion === "padre" ? t.dependientes_padre : t.dependientes_hijo}
        </li>
      ))}
    </ul>
  );
}

function TarjetaProceso({
  proceso,
  recurso,
  cierre,
  bajando,
  ocupado,
  resultado,
  onIniciarBajar,
  onCancelarBajar,
  onBajar,
  onIniciarCierre,
  onCancelarCierre,
  onCambiarCasilla,
  onAvanzar,
  onVolver,
  onCerrar,
}: {
  proceso: AnalisisProceso;
  recurso: Recurso;
  cierre: Cierre | null;
  bajando: boolean;
  ocupado: boolean;
  resultado: Resultado | null;
  onIniciarBajar: (pid: number) => void;
  onCancelarBajar: () => void;
  onBajar: () => void;
  onIniciarCierre: (pid: number) => void;
  onCancelarCierre: () => void;
  onCambiarCasilla: (valor: boolean) => void;
  onAvanzar: () => void;
  onVolver: () => void;
  onCerrar: () => void;
}) {
  const cerrando = cierre?.pid === proceso.pid;
  return (
    <li className="space-y-4 rounded-2xl bg-white p-5 shadow-[0_2px_16px_rgb(90_60_30/0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[17px] font-semibold">
          {proceso.nombre}{" "}
          <span className="text-[14px] font-normal text-[#6B6B80]">
            PID {proceso.pid}
          </span>
        </h4>
        <Riesgo valor={proceso.riesgo} />
      </div>

      <div className="space-y-2 text-[15px]">
        <p>
          <span className="font-semibold">{t.explicacion}: </span>
          {proceso.que_es}
        </p>
        <p>
          <span className="font-semibold">{t.si_se_baja}: </span>
          {proceso.si_se_baja}
        </p>
        <p>
          <span className="font-semibold">{t.si_se_cierra}: </span>
          {proceso.si_se_cierra}
        </p>
      </div>

      <div className="space-y-1">
        <p className="text-[14px] font-semibold text-[#6B6B80]">
          {t.dependientes}
        </p>
        <Dependientes lista={proceso.dependientes} />
      </div>

      {cerrando && cierre?.paso === 1 && (
        <div className="space-y-3 rounded-2xl bg-[#F5F0E8] p-4">
          <p className="font-semibold">{t.paso1_titulo}</p>
          <p className="text-[15px]">{t.paso1_aviso}</p>
          <div className="flex flex-wrap gap-3">
            <Button className={BOTON_PRIMARIO} onClick={onAvanzar}>
              {t.continuar}
            </Button>
            <Button className={BOTON_SECUNDARIO} onClick={onCancelarCierre}>
              {t.cancelar}
            </Button>
          </div>
        </div>
      )}

      {cerrando && cierre?.paso === 2 && (
        <div className="space-y-3 rounded-2xl bg-[#F5F0E8] p-4">
          <label className="flex items-start gap-3 text-[15px]">
            <input
              type="checkbox"
              className="mt-1 size-4"
              checked={cierre.casilla}
              onChange={(e) => onCambiarCasilla(e.target.checked)}
            />
            <span>{t.paso2_casilla}</span>
          </label>
          <div className="flex flex-wrap gap-3">
            <Button className={BOTON_SECUNDARIO} onClick={onVolver}>
              {t.volver}
            </Button>
            <Button
              className={BOTON_PRIMARIO}
              onClick={onCerrar}
              disabled={!cierre.casilla || ocupado}
            >
              {t.cerrar}
            </Button>
          </div>
        </div>
      )}

      {bajando && (
        <div className="space-y-3 rounded-2xl bg-[#F5F0E8] p-4">
          <p className="font-semibold">
            {t.bajar_titulo} {proceso.nombre}
          </p>
          <p className="text-[15px]">{t.bajar_aviso}</p>
          <div className="flex flex-wrap gap-3">
            <Button
              className={BOTON_PRIMARIO}
              onClick={onBajar}
              disabled={ocupado}
            >
              {t.confirmar_bajar}
            </Button>
            <Button className={BOTON_SECUNDARIO} onClick={onCancelarBajar}>
              {t.cancelar}
            </Button>
          </div>
        </div>
      )}

      {!cerrando && !bajando && (
        <div className="flex flex-wrap gap-3">
          {recurso === "cpu" && (
            <Button
              className={BOTON_PRIMARIO}
              onClick={() => onIniciarBajar(proceso.pid)}
              disabled={ocupado}
            >
              {t.liberar_cpu}
            </Button>
          )}
          <Button
            className={recurso === "ram" ? BOTON_PRIMARIO : BOTON_SECUNDARIO}
            onClick={() => onIniciarCierre(proceso.pid)}
            disabled={ocupado}
          >
            {recurso === "ram" ? t.liberar_ram : t.cerrar}
          </Button>
        </div>
      )}

      {resultado && (
        <p role="status" className="text-[15px] text-[#6B6B80]">
          {resultado.tipo === "ok"
            ? resultado.mensaje
            : `${t.error}: ${resultado.mensaje}`}
        </p>
      )}
    </li>
  );
}

export function LiberacionProcesos({ recurso }: { recurso: Recurso }) {
  const [fase, setFase] = useState<Fase>("libre");
  const [harnesses, setHarnesses] = useState<Harness[]>([]);
  const [harness, setHarness] = useState<string | null>(null);
  const [analisis, setAnalisis] = useState<{
    id: string;
    datos: AnalisisLiberacionV1;
  } | null>(null);
  const [cierre, setCierre] = useState<Cierre | null>(null);
  const [bajando, setBajando] = useState<number | null>(null);
  const [resultados, setResultados] = useState<Record<number, Resultado>>({});
  const [auditoria, setAuditoria] = useState<AuditoriaSalida | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controlador = useRef<AbortController | null>(null);

  useEffect(() => {
    obtenerHarnesses()
      .then((h) => {
        const disponibles = h.filter((x) => x.disponible);
        setHarnesses(disponibles);
        setHarness(disponibles[0]?.nombre ?? null);
      })
      .catch(() => setHarnesses([]));
    obtenerAuditoria()
      .then(setAuditoria)
      .catch(() => setAuditoria(null));
    const actual = controlador;
    return () => actual.current?.abort();
  }, []);

  const analizar = async () => {
    if (!harness) return;
    controlador.current?.abort();
    const c = new AbortController();
    controlador.current = c;
    setFase("analizando");
    setError(null);
    try {
      const r = await analizarLiberacion(recurso, harness, c.signal);
      if (!r) {
        setFase("libre");
        return;
      }
      setAnalisis({ id: r.id, datos: r.analisis });
      setResultados({});
      setBajando(null);
      setFase("listo");
    } catch (e) {
      if (c.signal.aborted) return;
      setError(mensajeDeError(e));
      setFase("error");
    }
  };

  const refrescarAuditoria = () =>
    obtenerAuditoria()
      .then(setAuditoria)
      .catch(() => undefined);

  const ejecutarCierre = async (pid: number) => {
    if (!analisis) return;
    setCierre(null);
    try {
      const r = await cerrarProceso(analisis.id, pid);
      setResultados((prev) => ({
        ...prev,
        [pid]: r.terminado
          ? { tipo: "ok", mensaje: t.aplicado }
          : { tipo: "error", mensaje: "El proceso no terminó con SIGTERM" },
      }));
      void refrescarAuditoria();
    } catch (e) {
      const mensaje = mensajeDeError(e);
      setResultados((prev) => ({ ...prev, [pid]: { tipo: "error", mensaje } }));
      // Si el proceso cambió o el análisis venció, hay que volver a analizar.
      setAnalisis(null);
      setFase("libre");
    }
  };

  const ejecutarBajar = async (pid: number) => {
    if (!analisis) return;
    setBajando(null);
    try {
      const r = await reniceLiberacion(analisis.id, pid);
      setResultados((prev) => ({
        ...prev,
        [pid]: {
          tipo: "ok",
          mensaje: `${t.prioridad_ajustada} (nice ${r.nice_anterior} → ${r.nice_nuevo})`,
        },
      }));
      void refrescarAuditoria();
    } catch (e) {
      const mensaje = mensajeDeError(e);
      if (e instanceof ErrorApi && e.codigo === "proceso_cambiado") {
        // El PID ya no es el analizado: el análisis no vale, hay que repetirlo.
        setAnalisis(null);
        setError(mensaje);
        setFase("error");
        return;
      }
      setResultados((prev) => ({ ...prev, [pid]: { tipo: "error", mensaje } }));
    }
  };

  const titulo = recurso === "cpu" ? t.titulo_cpu : t.titulo_ram;
  const ocupado = fase === "analizando";
  const procesos = analisis?.datos.procesos ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-[#6B6B80]">{titulo}</p>
        {fase !== "consentir" && (
          <Button
            className={BOTON_PRIMARIO}
            disabled={ocupado || harnesses.length === 0}
            onClick={() => setFase("consentir")}
          >
            {ocupado ? t.analizando : t.analizar}
          </Button>
        )}
      </div>

      {harnesses.length === 0 && (
        <p className="text-[15px] text-[#6B6B80]">
          {textos.analisis.sin_disponibles}
        </p>
      )}

      {fase === "consentir" && (
        <div className="space-y-4 rounded-2xl bg-[#F5F0E8] p-5">
          <p className="font-semibold">
            {textos.analisis.consentimiento_titulo}
          </p>
          <p className="text-[15px]">{textos.analisis.consentimiento_aviso}</p>
          <div className="flex flex-wrap gap-2">
            {harnesses.map((h) => (
              <button
                key={h.nombre}
                type="button"
                aria-pressed={harness === h.nombre}
                onClick={() => setHarness(h.nombre)}
                className={`h-9 rounded-full px-4 text-[14px] ${
                  harness === h.nombre
                    ? "bg-[#1C1C22] text-white"
                    : "bg-white text-[#1F1F2E]"
                }`}
              >
                {h.nombre}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button className={BOTON_PRIMARIO} onClick={() => void analizar()}>
              {textos.analisis.aceptar}
            </Button>
            <Button
              className={BOTON_SECUNDARIO}
              onClick={() => setFase("libre")}
            >
              {textos.analisis.cancelar}
            </Button>
          </div>
        </div>
      )}

      {fase === "error" && error && (
        <p role="alert" className="text-[15px] text-[#C2410C]">
          {textos.analisis.error}: {error}
        </p>
      )}

      {fase === "listo" && procesos.length === 0 && (
        <p className="text-[15px] text-[#6B6B80]">
          {textos.analisis.sin_propuestas}
        </p>
      )}

      {fase === "listo" && procesos.length > 0 && (
        <ul className="space-y-4">
          {procesos.map((p) => (
            <TarjetaProceso
              key={p.pid}
              proceso={p}
              recurso={recurso}
              cierre={cierre}
              bajando={bajando === p.pid}
              ocupado={ocupado}
              resultado={resultados[p.pid] ?? null}
              onIniciarBajar={(pid) => {
                setCierre(null);
                setBajando(pid);
              }}
              onCancelarBajar={() => setBajando(null)}
              onBajar={() => void ejecutarBajar(p.pid)}
              onIniciarCierre={(pid) => {
                setBajando(null);
                setCierre({ pid, paso: 1 });
              }}
              onCancelarCierre={() => setCierre(null)}
              onCambiarCasilla={(valor) =>
                setCierre((c) =>
                  c && c.paso === 2 ? { ...c, casilla: valor } : c,
                )
              }
              onAvanzar={() =>
                setCierre({ pid: p.pid, paso: 2, casilla: false })
              }
              onVolver={() => setCierre({ pid: p.pid, paso: 1 })}
              onCerrar={() => void ejecutarCierre(p.pid)}
            />
          ))}
        </ul>
      )}

      {fase === "libre" && (
        <p className="text-[15px] text-[#6B6B80]">{t.sin_analisis}</p>
      )}

      <div className="space-y-2">
        <p className="text-[14px] font-semibold text-[#6B6B80]">
          {t.auditoria_titulo}
        </p>
        {auditoria && auditoria.entradas.length > 0 ? (
          <ul className="space-y-1 text-[14px]">
            {auditoria.entradas
              .slice(-10)
              .reverse()
              .map((e) => (
                <li key={`${e.fecha}-${e.accion}-${e.pid}`}>
                  {e.fecha} · {e.accion} · {e.nombre} (PID {e.pid})
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-[14px] text-[#6B6B80]">{t.auditoria_vacia}</p>
        )}
      </div>
    </div>
  );
}
