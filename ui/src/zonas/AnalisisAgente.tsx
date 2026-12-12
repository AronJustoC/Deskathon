import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  analizarConHarness,
  cancelarAnalisis,
  ErrorAgente,
  type Harness,
  mensajeDeError,
  obtenerHarnesses,
} from "@/api/cliente";
import { Button } from "@/componentes/ui/button";
import type { PropuestaAgente } from "@/contrato/analisis_v1";
import { textos } from "@/textos/es";

const t = textos.analisis;

const clave = (harness: string) => `analisis.consentimiento.${harness}`;
const yaAceptado = (harness: string) =>
  sessionStorage.getItem(clave(harness)) === "1";

type Estado =
  | { fase: "libre" }
  | { fase: "consentir" }
  | { fase: "analizando" }
  | { fase: "listo"; propuestas: PropuestaAgente[] }
  | { fase: "cancelado" }
  | { fase: "error"; mensaje: string };

interface Props {
  /** Botón de aprobación de una propuesta; null si solo es informativa. */
  renderAprobacion: (propuesta: PropuestaAgente) => ReactNode;
  /** Abre la aprobación con los ids del plan (cuarentena); reutiliza el diálogo. */
  onEjecutarPlan?: (ids: string[]) => void;
}

export function AnalisisAgente({ renderAprobacion, onEjecutarPlan }: Props) {
  const [harnesses, setHarnesses] = useState<Harness[]>([]);
  const [elegido, setElegido] = useState("");
  const [estado, setEstado] = useState<Estado>({ fase: "libre" });
  const abortar = useRef<AbortController | null>(null);
  const jobId = useRef<string | null>(null);

  /** Corta el polling y cancela en el servidor el job pendiente, si hay. */
  function soltarJob() {
    abortar.current?.abort();
    if (jobId.current) void cancelarAnalisis(jobId.current);
    jobId.current = null;
  }

  useEffect(() => {
    obtenerHarnesses()
      .then((hs) => setHarnesses(hs.filter((h) => h.disponible)))
      .catch(() => setHarnesses([]));
  }, []);

  // Al desmontar se corta el polling (fetch y timer) y se cancela el job.
  // biome-ignore lint/correctness/useExhaustiveDependencies: soltarJob solo usa refs
  useEffect(() => soltarJob, []);

  async function ejecutar(harness: string) {
    soltarJob();
    const control = new AbortController();
    abortar.current = control;
    setEstado({ fase: "analizando" });
    try {
      const propuestas = await analizarConHarness(
        harness,
        control.signal,
        (id) => {
          jobId.current = id;
        },
      );
      if (control.signal.aborted) return;
      jobId.current = null;
      setEstado(
        propuestas ? { fase: "listo", propuestas } : { fase: "cancelado" },
      );
    } catch (e) {
      if (control.signal.aborted) return;
      jobId.current = null;
      setEstado({
        fase: "error",
        mensaje: e instanceof ErrorAgente ? e.detalle : mensajeDeError(e),
      });
    }
  }

  function pedirAnalisis() {
    if (!elegido) return;
    if (yaAceptado(elegido)) void ejecutar(elegido);
    else setEstado({ fase: "consentir" });
  }

  function aceptar() {
    sessionStorage.setItem(clave(elegido), "1");
    void ejecutar(elegido);
  }

  // Plan: los archivos que el agente propone mover a cuarentena (ids de disco).
  const planIds =
    estado.fase === "listo"
      ? estado.propuestas
          .filter((p) => p.accion === "mover_a_cuarentena")
          .map((p) => p.recomendacion_id)
      : [];

  return (
    <section aria-label={t.titulo} className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-[#1F1F2E] text-[17px] tracking-[-0.01em]">
          {t.titulo}
        </h3>
      </header>
      {harnesses.length === 0 ? (
        <p className="text-[#6B6B80] text-sm">{t.sin_disponibles}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[#6B6B80] text-sm">
            {t.harness}
            <select
              className="rounded-full bg-[#EEEDF4] px-4 py-1.5 text-[#1F1F2E] hover:bg-[#E4E2EE]"
              value={elegido}
              onChange={(e) => {
                setElegido(e.target.value);
                setEstado({ fase: "libre" });
              }}
            >
              <option value="">{t.elegir}</option>
              {harnesses.map((h) => (
                <option key={h.nombre} value={h.nombre}>
                  {h.nombre}
                </option>
              ))}
            </select>
          </label>
          <Button
            className="rounded-full bg-[#1C1C22] px-6 text-white hover:bg-[#33333D] disabled:opacity-40"
            disabled={!elegido || estado.fase === "analizando"}
            onClick={pedirAnalisis}
          >
            {t.analizar}
          </Button>
        </div>
      )}

      {estado.fase === "consentir" && (
        <div
          role="alertdialog"
          aria-label={t.consentimiento_titulo}
          className="space-y-3 rounded-2xl bg-[#F4F3F8] p-4 text-[#1F1F2E] text-sm"
        >
          <p className="font-semibold">{t.consentimiento_titulo}</p>
          <p>{`${t.consentimiento_aviso} ${elegido}.`}</p>
          <div className="flex justify-end gap-2">
            <Button
              className="h-11 rounded-full bg-[#1C1C22] px-6 text-[15px] font-medium text-white hover:bg-[#33333D] disabled:opacity-50"
              onClick={aceptar}
            >
              {t.aceptar}
            </Button>
            <Button
              className="h-11 rounded-full bg-[#F5F0E8] px-6 text-[15px] font-medium text-[#1F1F2E] hover:bg-[#EDE6DA]"
              onClick={() => setEstado({ fase: "libre" })}
            >
              {t.cancelar}
            </Button>
          </div>
        </div>
      )}

      <p role="status" className="text-[#6B6B80] text-sm">
        {estado.fase === "analizando" && t.analizando}
        {estado.fase === "listo" && t.listo}
        {estado.fase === "cancelado" && t.cancelado}
        {estado.fase === "error" &&
          `${t.error}: ${estado.mensaje}. ${t.error_fallback}`}
      </p>

      {estado.fase === "listo" && (
        <div className="space-y-3">
          <h4 className="font-semibold text-[#1F1F2E] text-[17px] tracking-[-0.01em]">
            {t.propuestas}
          </h4>
          {planIds.length > 0 && onEjecutarPlan && (
            <Button
              className="h-11 rounded-full bg-[#1C1C22] px-6 text-[15px] font-medium text-white hover:bg-[#33333D] disabled:opacity-50"
              onClick={() => onEjecutarPlan(planIds)}
            >
              {`${t.ejecutar_plan} (${planIds.length})`}
            </Button>
          )}
          {estado.propuestas.length === 0 ? (
            <p className="text-[#6B6B80] text-sm">{t.sin_propuestas}</p>
          ) : (
            <ol className="grid gap-4 md:grid-cols-2">
              {estado.propuestas.map((p) => (
                <li
                  key={`${p.orden}-${p.recomendacion_id}`}
                  className="space-y-2 rounded-[22px] bg-white/70 p-5 text-sm ring-1 ring-white/80 shadow-[0_6px_20px_rgb(15_15_40/0.05)]"
                >
                  <h4 className="font-semibold text-[#1F1F2E] text-[17px] tracking-[-0.01em]">{`${p.orden}. ${textos.recomendaciones.sistema.acciones[p.accion]}`}</h4>
                  <p className="text-[#6B6B80] text-[15px]">
                    {p.justificacion}
                  </p>
                  {p.accion === "mover_a_cuarentena"
                    ? null
                    : (renderAprobacion(p) ?? (
                        <p className="text-[#6B6B80] text-[15px]">
                          {t.solo_lectura}
                        </p>
                      ))}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
