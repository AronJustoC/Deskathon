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
        className="max-h-[85vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>{t.titulo}</DialogTitle>
        </DialogHeader>
        {cargando && !plan && <p>{t.cargando_plan}</p>}
        {error && <p role="alert">{error}</p>}
        {plan && !salida && (
          <ul className="space-y-2">
            {plan.elementos.map((elemento) => (
              <li key={elemento.id} className="rounded-md border p-3">
                <dl className="space-y-1 text-sm">
                  <dt>{r.ruta}</dt>
                  <dd>{elemento.ruta}</dd>
                  <dt>{r.tamano}</dt>
                  <dd>{formatoBytes(elemento.tamano_bytes)}</dd>
                  <dt>{t.accion}</dt>
                  <dd>{r.mover_a_cuarentena}</dd>
                  <dt>{t.destino}</dt>
                  <dd>{elemento.destino}</dd>
                  <dt>{t.riesgo}</dt>
                  <dd>{r.riesgo[elemento.riesgo]}</dd>
                  <dt>{r.consecuencias}</dt>
                  <dd>
                    {elemento.consecuencias?.procesos_abiertos == null
                      ? r.consecuencias_desconocidas
                      : elemento.consecuencias.procesos_abiertos.length === 0
                        ? r.sin_consecuencias
                        : elemento.consecuencias.procesos_abiertos
                            .map((p) => `${p.nombre} (${p.pid})`)
                            .join(", ")}
                  </dd>
                  <dt>{r.programas}</dt>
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
          <ul className="space-y-2" aria-label={t.resultados}>
            {salida.resultados.map((resultado) => (
              <li key={resultado.id}>
                <span>{resultado.estado === "ok" ? t.ok : t.error}</span>
                {resultado.estado === "error" && resultado.error && (
                  <span>: {resultado.error}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button data-cancelar variant="outline" onClick={onCerrar}>
            {salida ? t.cerrar : t.cancelar}
          </Button>
          {!salida && (
            <Button disabled={!plan || cargando} onClick={confirmar}>
              {cargando && plan ? t.aplicando : t.confirmar}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
