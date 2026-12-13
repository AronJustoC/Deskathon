import { useEffect, useId, useState } from "react";
import {
  analizarLiberacion,
  cerrarProceso,
  ErrorApi,
  mensajeDeError,
  obtenerAuditoria,
  reniceLiberacion,
} from "@/api/cliente";
import { CabeceraAnalisis } from "@/componentes/analisis/CabeceraAnalisis";
import { ListaAnalisis } from "@/componentes/analisis/ListaAnalisis";
import {
  PanelConfirmacion,
  type Resultado,
  type Seccion,
  TarjetaAnalisis,
} from "@/componentes/analisis/TarjetaAnalisis";
import { useAnalisis } from "@/componentes/analisis/useAnalisis";
import { BOTON_PRIMARIO, BOTON_SECUNDARIO } from "@/componentes/controles";
import { EstadoPanel } from "@/componentes/Panel";
import { Button } from "@/componentes/ui/button";
import type {
  AnalisisLiberacionV1,
  AnalisisProceso,
  AuditoriaSalida,
} from "@/contrato/liberacion_v1";
import { formatoBytes } from "@/formato";
import { textos } from "@/textos/es";

const t = textos.liberacion;

type Recurso = "cpu" | "ram";

type Cierre =
  { pid: number; paso: 1 } | { pid: number; paso: 2; casilla: boolean };

interface Analisis {
  id: string;
  analisis: AnalisisLiberacionV1;
}

function Dependientes({ lista }: { lista: AnalisisProceso["dependientes"] }) {
  return (
    <div className="space-y-1 text-[15px]">
      <p className="font-semibold">{t.dependientes}</p>
      {lista === null ? (
        <p className="text-[#6B6B80]">{t.dependientes_no_verificable}</p>
      ) : lista.length === 0 ? (
        <p className="text-[#6B6B80]">{t.dependientes_ninguno}</p>
      ) : (
        <ul className="space-y-1 text-[#4B4B5E]">
          {lista.map((d) => (
            <li key={`${d.pid}-${d.relacion}`}>
              {d.nombre} (PID {d.pid}) ·{" "}
              {d.relacion === "padre"
                ? t.dependientes_padre
                : t.dependientes_hijo}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** "PID 4321 · 35 % CPU" o "PID 4321 · 900 MB": lo que el proceso consume del recurso. */
function subtitulo(proceso: AnalisisProceso, recurso: Recurso) {
  const base = `PID ${proceso.pid}`;
  if (recurso === "cpu" && proceso.cpu_porcentaje != null)
    return `${base} · ${Math.round(proceso.cpu_porcentaje)} % CPU`;
  if (recurso === "ram" && proceso.memoria_bytes != null)
    return `${base} · ${formatoBytes(proceso.memoria_bytes)}`;
  return base;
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
  /** Hay una acción en curso: se bloquean los botones para no repetirla. */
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
  const secciones: Seccion[] = [
    { etiqueta: t.explicacion, texto: proceso.que_es },
  ];
  if (recurso === "cpu")
    secciones.push({ etiqueta: t.si_se_baja, texto: proceso.si_se_baja });
  secciones.push({ etiqueta: t.si_se_cierra, texto: proceso.si_se_cierra });

  return (
    <TarjetaAnalisis
      titulo={proceso.nombre}
      subtitulo={subtitulo(proceso, recurso)}
      riesgo={proceso.riesgo}
      secciones={secciones}
      resultado={resultado}
      acciones={
        !cerrando &&
        !bajando && (
          <>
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
          </>
        )
      }
    >
      <Dependientes lista={proceso.dependientes} />

      {cerrando && cierre?.paso === 1 && (
        <PanelConfirmacion titulo={t.paso1_titulo}>
          <p>{t.paso1_aviso}</p>
          <div className="flex flex-wrap gap-3">
            <Button className={BOTON_PRIMARIO} onClick={onAvanzar}>
              {t.continuar}
            </Button>
            <Button className={BOTON_SECUNDARIO} onClick={onCancelarCierre}>
              {t.cancelar}
            </Button>
          </div>
        </PanelConfirmacion>
      )}

      {cerrando && cierre?.paso === 2 && (
        <PanelConfirmacion titulo={`${t.paso1_titulo} ${proceso.nombre}`}>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-[#FF6B3D]"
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
        </PanelConfirmacion>
      )}

      {bajando && (
        <PanelConfirmacion titulo={`${t.bajar_titulo} ${proceso.nombre}`}>
          <p>{t.bajar_aviso}</p>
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
        </PanelConfirmacion>
      )}
    </TarjetaAnalisis>
  );
}

function Auditoria({ auditoria }: { auditoria: AuditoriaSalida | null }) {
  const tituloId = useId();
  const entradas = auditoria?.entradas ?? [];
  return (
    <section aria-labelledby={tituloId} className="space-y-2">
      <h4
        id={tituloId}
        className="text-[17px] font-semibold tracking-[-0.01em]"
      >
        {t.auditoria_titulo}
      </h4>
      {entradas.length > 0 ? (
        <ul className="space-y-1 text-[15px] text-[#4B4B5E]">
          {entradas
            .slice(-10)
            .reverse()
            .map((e) => (
              <li key={`${e.fecha}-${e.accion}-${e.pid}`}>
                {e.fecha} · {e.accion} · {e.nombre} (PID {e.pid})
              </li>
            ))}
        </ul>
      ) : (
        <EstadoPanel tipo="vacio" mensaje={t.auditoria_vacia} />
      )}
    </section>
  );
}

/** Análisis con asistente de memoria o CPU: mismas cabecera, lista y tarjetas que disco. */
export function LiberacionProcesos({ recurso }: { recurso: Recurso }) {
  const [cierre, setCierre] = useState<Cierre | null>(null);
  const [bajando, setBajando] = useState<number | null>(null);
  const [enCurso, setEnCurso] = useState<number | null>(null);
  const [resultados, setResultados] = useState<Record<number, Resultado>>({});
  const [auditoria, setAuditoria] = useState<AuditoriaSalida | null>(null);

  const control = useAnalisis<Analisis>({
    clave: recurso,
    ejecutar: (harness, signal, alCrear) =>
      analizarLiberacion(recurso, harness, signal, alCrear),
    alListo: () => {
      setResultados({});
      setBajando(null);
      setCierre(null);
    },
  });
  const { estado } = control;
  const analisis = estado.fase === "listo" ? estado.resultado : null;
  const procesos = analisis?.analisis.procesos ?? [];

  useEffect(() => {
    obtenerAuditoria()
      .then(setAuditoria)
      .catch(() => setAuditoria(null));
  }, []);

  const refrescarAuditoria = () =>
    obtenerAuditoria()
      .then(setAuditoria)
      .catch(() => undefined);

  const registrar = (pid: number, resultado: Resultado) =>
    setResultados((prev) => ({ ...prev, [pid]: resultado }));

  const ejecutarCierre = async (pid: number) => {
    if (!analisis) return;
    setCierre(null);
    setEnCurso(pid);
    try {
      const r = await cerrarProceso(analisis.id, pid);
      registrar(
        pid,
        r.terminado
          ? { tipo: "ok", mensaje: t.aplicado }
          : { tipo: "error", mensaje: t.no_termino },
      );
      void refrescarAuditoria();
    } catch (e) {
      // Si el proceso cambió o el análisis venció, hay que volver a analizar.
      control.invalidar(mensajeDeError(e));
    } finally {
      setEnCurso(null);
    }
  };

  const ejecutarBajar = async (pid: number) => {
    if (!analisis) return;
    setBajando(null);
    setEnCurso(pid);
    try {
      const r = await reniceLiberacion(analisis.id, pid);
      registrar(pid, {
        tipo: "ok",
        mensaje: `${t.prioridad_ajustada} (nice ${r.nice_anterior} → ${r.nice_nuevo})`,
      });
      void refrescarAuditoria();
    } catch (e) {
      const mensaje = mensajeDeError(e);
      // El PID ya no es el analizado: el análisis no vale, hay que repetirlo.
      if (e instanceof ErrorApi && e.codigo === "proceso_cambiado")
        control.invalidar(mensaje);
      else registrar(pid, { tipo: "error", mensaje: `${t.error}: ${mensaje}` });
    } finally {
      setEnCurso(null);
    }
  };

  return (
    <section aria-label={textos.analisis.titulo} className="space-y-6">
      <CabeceraAnalisis control={control} />

      {(estado.fase === "libre" || estado.fase === "cancelado") && (
        <EstadoPanel tipo="vacio" mensaje={t.sin_analisis} />
      )}

      {estado.fase === "listo" && (
        <ListaAnalisis total={procesos.length}>
          {procesos.map((p) => (
            <TarjetaProceso
              key={p.pid}
              proceso={p}
              recurso={recurso}
              cierre={cierre}
              bajando={bajando === p.pid}
              ocupado={enCurso !== null}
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
        </ListaAnalisis>
      )}

      <Auditoria auditoria={auditoria} />
    </section>
  );
}
