import { useEffect, useState } from "react";
import { aplicarPlan, crearPlan, mensajeDeError } from "@/api/cliente";
import { Button } from "@/componentes/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/componentes/ui/dialog";
import type { ApplySalida, PlanSalida } from "@/contrato/api_v1";
import { formatoBytes } from "@/formato";
import { textos } from "@/textos/es";

const t = textos.aprobacion;
const r = textos.recomendaciones;

const CHIP_RIESGO = {
  bajo: "bg-[#FF6B3D]/12 text-[#C2410C]",
  medio: "bg-[#FB923C]/15 text-[#C2410C]",
  alto: "bg-[#C2410C] text-white",
} as const;

interface Props {
  ids: string[];
  abierto: boolean;
  onCerrar: () => void;
  onAplicado: (salida: ApplySalida) => void;
}

export function DialogoAprobacion({
  ids,
  abierto,
  onCerrar,
  onAplicado,
}: Props) {
  const [plan, setPlan] = useState<PlanSalida | null>(null);
  const [salida, setSalida] = useState<ApplySalida | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  useEffect(() => {
    if (!abierto) return;
    let vigente = true;
    setPlan(null);
    setSalida(null);
    setError(null);
    setCargando(true);
    crearPlan(ids)
      .then((resultado) => {
        if (vigente) setPlan(resultado);
      })
      .catch((e: unknown) => {
        if (vigente) setError(mensajeDeError(e));
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [abierto, ids]);

  async function confirmar() {
    if (!plan || cargando || salida) return;
    setError(null);
    setCargando(true);
    try {
      const resultado = await aplicarPlan(plan.plan_id);
      setSalida(resultado);
      onAplicado(resultado);
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={(open) => !open && onCerrar()}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          document.querySelector<HTMLButtonElement>("[data-cancelar]")?.focus();
        }}
        className="max-h-[85vh] overflow-y-auto rounded-[28px] border-0 bg-white p-7 shadow-[0_2px_16px_rgb(90_60_30/0.06)] text-[#1F1F2E]"
      >
        <DialogHeader>
          <DialogTitle className="font-semibold text-[#1F1F2E] text-[17px] tracking-[-0.01em]">
            {t.titulo}
          </DialogTitle>
        </DialogHeader>
        {cargando && !plan && (
          <p className="text-[#6B6B80] text-sm">{t.cargando_plan}</p>
        )}
        {error && (
          <p role="alert" className="text-[#C2410C] text-sm">
            {error}
          </p>
        )}
        {plan && !salida && (
          <ul className="grid gap-4">
            {plan.elementos.map((elemento) => (
              <li key={elemento.id} className="rounded-2xl bg-[#F4F3F8] p-3">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-[#6B6B80]">{r.ruta}</dt>
                  <dd className="break-all">{elemento.ruta}</dd>
                  <dt className="text-[#6B6B80]">{r.tamano}</dt>
                  <dd>{formatoBytes(elemento.tamano_bytes)}</dd>
                  <dt className="text-[#6B6B80]">{t.accion}</dt>
                  <dd>{r.mover_a_cuarentena}</dd>
                  <dt className="text-[#6B6B80]">{t.destino}</dt>
                  <dd className="break-all">{elemento.destino}</dd>
                  <dt className="text-[#6B6B80]">{t.riesgo}</dt>
                  <dd>
                    <span
                      className={`inline-block rounded-full px-3 py-1 font-medium text-[13px] tracking-[-0.005em] ${CHIP_RIESGO[elemento.riesgo]}`}
                    >
                      {r.riesgo[elemento.riesgo]}
                    </span>
                  </dd>
                  <dt className="text-[#6B6B80]">{r.consecuencias}</dt>
                  <dd>
                    {elemento.consecuencias?.procesos_abiertos == null
                      ? r.consecuencias_desconocidas
                      : elemento.consecuencias.procesos_abiertos.length === 0
                        ? r.sin_consecuencias
                        : elemento.consecuencias.procesos_abiertos
                            .map((p) => `${p.nombre} (${p.pid})`)
                            .join(", ")}
                  </dd>
                  <dt className="text-[#6B6B80]">{r.programas}</dt>
                  <dd>
                    {elemento.consecuencias?.programas == null
                      ? r.consecuencias_desconocidas
                      : elemento.consecuencias.programas.length === 0
                        ? r.sin_consecuencias
                        : elemento.consecuencias.programas
                            .map((p) => `${p.nombre} (${p.pid})`)
                            .join(", ")}
                  </dd>
                </dl>
              </li>
            ))}
          </ul>
        )}
        {salida && (
          <ul className="grid gap-4" aria-label={t.resultados}>
            {salida.resultados.map((resultado) => (
              <li
                key={resultado.id}
                className="rounded-2xl bg-[#F4F3F8] px-3 py-2 text-sm"
              >
                <span>{resultado.estado === "ok" ? t.ok : t.error}</span>
                {resultado.estado === "error" && resultado.error && (
                  <span>: {resultado.error}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button
            data-cancelar
            variant="ghost"
            className="h-11 rounded-full bg-[#F5F0E8] hover:bg-[#EDE6DA] text-[15px] font-medium"
            onClick={onCerrar}
          >
            {salida ? t.cerrar : t.cancelar}
          </Button>
          {!salida && (
            <Button
              className="h-11 rounded-full bg-[#1C1C22] px-6 text-[15px] font-medium text-white hover:bg-[#33333D] disabled:opacity-50"
              disabled={!plan || cargando}
              onClick={confirmar}
            >
              {cargando && plan ? t.aplicando : t.confirmar}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
