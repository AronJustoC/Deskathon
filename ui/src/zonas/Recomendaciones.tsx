import { useState } from "react";
import { mensajeDeError, renice } from "@/api/cliente";
import { Button } from "@/componentes/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/componentes/ui/popover";
import type { PropuestaAgente } from "@/contrato/analisis_v1";
import type { Recomendacion, RecomendacionSistema } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import type { Recurso } from "@/lib/recursos";
import { textos } from "@/textos/es";
import { AnalisisAgente } from "./AnalisisAgente";

const t = textos.recomendaciones;
const ta = textos.analisis;

interface Props {
  /** Recurso elegido en el paso 1: solo se muestran sus recomendaciones. */
  recurso: Recurso;
  recomendaciones: Recomendacion[];
  /** Recomendaciones de rendimiento; null o vacío oculta la sección. */
  sistema?: RecomendacionSistema[] | null;
  /** Mapa `no_disponible` del informe: da la razón cuando `consecuencias` es null. */
  noDisponible?: Record<string, string>;
  onMover: (ids: string[]) => void;
}

/** Tarjeta de vidrio: fondo tenue, borde blanco y sombra suave. */
const TARJETA =
  "rounded-[28px] bg-[#F5F0E8] p-7 text-[#1F1F2E] shadow-[0_2px_16px_rgb(90_60_30/0.06)]";

const CHIP_RIESGO = {
  bajo: "bg-[#FF6B3D]/12 text-[#C2410C]",
  medio: "bg-[#FB923C]/15 text-[#C2410C]",
  alto: "bg-[#C2410C] text-white",
} as const;

const BOTON_SECUNDARIO =
  "h-11 rounded-full bg-[#F5F0E8] px-4 font-medium text-[#1F1F2E] text-[15px] hover:bg-[#EDE6DA] active:scale-[0.98] focus-visible:outline-[#FF6B3D]";

function Consecuencias({ rec, razon }: { rec: Recomendacion; razon?: string }) {
  const procesos = rec.consecuencias?.procesos_abiertos;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="link"
          size="sm"
          className="px-0 text-[#C2410C] hover:text-[#9A3412]"
        >
          {t.consecuencias}
        </Button>
      </PopoverTrigger>
      <PopoverContent>
        {procesos == null ? (
          <p>
            {t.consecuencias_desconocidas}
            {razon ? ` (${razon})` : ""}
          </p>
        ) : procesos.length === 0 ? (
          <p>{t.sin_consecuencias}</p>
        ) : (
          <ul>
            {procesos.map((p) => (
              <li key={p.pid}>{`${p.nombre} (${p.pid})`}</li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Elemento({
  rec,
  razon,
  marcada,
  alMarcar,
}: {
  rec: Recomendacion;
  razon?: string;
  marcada: boolean;
  alMarcar: () => void;
}) {
  const [abierto, setAbierto] = useState(false);
  return (
    <li
      className={`${TARJETA} space-y-3 ${marcada ? "ring-1 ring-[#FF6B3D]/60" : ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`rounded-full px-3 py-1 font-medium text-[13px] tracking-[-0.005em] ${CHIP_RIESGO[rec.riesgo]}`}
        >
          {t.riesgo[rec.riesgo]}
        </span>
        <input
          type="checkbox"
          className="size-4 accent-[#FF6B3D]"
          checked={marcada}
          onChange={alMarcar}
          aria-label={rec.beneficio_texto}
        />
      </div>
      <div className="space-y-1">
        <p className="font-semibold text-[17px] leading-snug tracking-[-0.01em]">
          {rec.beneficio_texto}
        </p>
        <p className="text-[#6B6B80] text-[15px]">{rec.riesgo_texto}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          className={BOTON_SECUNDARIO}
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          {abierto ? t.ocultar_detalle : t.ver_detalle}
        </Button>
        <Consecuencias rec={rec} razon={razon} />
      </div>
      {abierto && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-2xl bg-white/70 p-3 text-[15px]">
          <dt className="text-[#6B6B80]">{t.ruta}</dt>
          <dd className="break-all">{rec.ruta}</dd>
          <dt className="text-[#6B6B80]">{t.tamano}</dt>
          <dd>{formatoBytes(rec.tamano_bytes)}</dd>
          <dt className="text-[#6B6B80]">{t.tipo_etiqueta}</dt>
          <dd>{t.tipo[rec.tipo]}</dd>
        </dl>
      )}
    </li>
  );
}

// Etiquetas locales: es.ts no tiene estas cadenas y no se toca en esta tarea.
const etSistema = {
  titulo: "Rendimiento del equipo",
  actual: "Valor actual",
  umbral: "Umbral",
  proceso: "Proceso",
  padre: "Proceso padre",
} as const;

function formatoValor(metrica: RecomendacionSistema["metrica"], n: number) {
  if (metrica === "uss_bytes") return formatoBytes(n);
  if (metrica === "procesos_zombi") return String(Math.round(n));
  return `${Math.round(n * 10) / 10}%`;
}

const etRenice = {
  aplicando: "Aplicando…",
  aplicado: "Prioridad bajada",
  error: "No se pudo bajar la prioridad",
} as const;

type EstadoRenice =
  | { fase: "libre" }
  | { fase: "aplicando" }
  | { fase: "aplicado"; anterior: number; nuevo: number }
  | { fase: "error"; mensaje: string };

function AccionRenice({ id, etiqueta }: { id: string; etiqueta: string }) {
  const [estado, setEstado] = useState<EstadoRenice>({ fase: "libre" });
  const aplicar = async () => {
    setEstado({ fase: "aplicando" });
    try {
      const r = await renice(id);
      setEstado({
        fase: "aplicado",
        anterior: r.nice_anterior,
        nuevo: r.nice_nuevo,
      });
    } catch (e) {
      setEstado({ fase: "error", mensaje: mensajeDeError(e) });
    }
  };
  return (
    <div className="space-y-1">
      <Button
        variant="ghost"
        size="sm"
        className={BOTON_SECUNDARIO}
        disabled={estado.fase === "aplicando" || estado.fase === "aplicado"}
        onClick={() => void aplicar()}
      >
        {etiqueta}
      </Button>
      <p role="status" className="text-[#6B6B80] text-[15px]">
        {estado.fase === "aplicando" && etRenice.aplicando}
        {estado.fase === "aplicado" &&
          `${etRenice.aplicado} (nice ${estado.anterior} → ${estado.nuevo})`}
        {estado.fase === "error" && `${etRenice.error}: ${estado.mensaje}`}
      </p>
    </div>
  );
}

function TarjetaSistema({ rec }: { rec: RecomendacionSistema }) {
  const tx = t.sistema.tipo[rec.tipo];
  const nombreMetrica = textos.metrica[rec.metrica];
  const accion = t.sistema.acciones[rec.accion];
  return (
    <li className={`${TARJETA} space-y-2`}>
      <span
        className={`inline-block rounded-full px-3 py-1 font-medium text-[13px] tracking-[-0.005em] ${CHIP_RIESGO[rec.riesgo]}`}
      >
        {t.riesgo[rec.riesgo]}
      </span>
      <h3 className="font-semibold text-[17px] tracking-[-0.01em]">
        {tx.titulo}
      </h3>
      <p className="text-[#6B6B80] text-[15px]">{tx.explicacion}</p>
      <p className="rounded-2xl bg-white/70 px-3 py-2 text-[15px]">
        {`${nombreMetrica}: ${etSistema.actual} ${formatoValor(rec.metrica, rec.valor)}, ${etSistema.umbral} ${formatoValor(rec.metrica, rec.umbral)}`}
        {rec.ventana_s !== null &&
          ` durante ${Math.max(1, Math.round(rec.ventana_s / 60))} min`}
      </p>
      {rec.proceso && (
        <p className="text-[15px]">{`${etSistema.proceso}: ${rec.proceso.nombre} (${rec.proceso.pid})`}</p>
      )}
      {rec.tipo === "proceso_zombi" && rec.pid_padre !== null && (
        <p className="text-[15px]">{`${etSistema.padre}: ${rec.pid_padre}`}</p>
      )}
      {rec.accion === "renice" ? (
        <AccionRenice id={rec.id} etiqueta={accion} />
      ) : rec.accion === "cerrar_proceso" ? null : (
        <p className="text-[#6B6B80] text-[15px]">{accion}</p>
      )}
    </li>
  );
}

/** Recurso al que pertenece una recomendación de rendimiento según su tipo. */
const RECURSO_DE_TIPO: Record<RecomendacionSistema["tipo"], Recurso> = {
  memoria_proceso: "ram",
  swap_alto: "ram",
  riesgo_oom: "ram",
  presion_memoria: "ram",
  cpu_sostenida: "cpu",
  presion_cpu: "cpu",
  segundo_plano: "cpu",
  proceso_zombi: "cpu",
};

export function Recomendaciones({
  recurso,
  recomendaciones,
  sistema = null,
  noDisponible = {},
  onMover,
}: Props) {
  const [marcadas, setMarcadas] = useState<string[]>([]);
  // Las recomendaciones de archivos (caché, instaladores) son de disco.
  const visibles = recurso === "disco" ? recomendaciones : [];
  const sistemaVisible = (sistema ?? []).filter(
    (rec) => RECURSO_DE_TIPO[rec.tipo] === recurso,
  );
  const alternar = (id: string) =>
    setMarcadas((m) =>
      m.includes(id) ? m.filter((x) => x !== id) : [...m, id],
    );

  // Aprobación de una propuesta del agente: reutiliza el flujo de renice.
  const aprobacion = (p: PropuestaAgente) => {
    if (
      p.accion === "renice" &&
      (sistema ?? []).some((r) => r.id === p.recomendacion_id)
    )
      return (
        <AccionRenice id={p.recomendacion_id} etiqueta={ta.aprobar_renice} />
      );
    // Sin acción de cuarentena en el enum del agente: solo se aprueba renice.
    return null;
  };

  // El panel del agente siempre aparece: no depende del recurso elegido.
  return (
    <section className="space-y-10">
      <div
        id="analisis-ia"
        className="scroll-mt-24 border-[#EDE6DA] border-b pb-10"
      >
        <AnalisisAgente
          renderAprobacion={aprobacion}
          onEjecutarPlan={onMover}
        />
      </div>
      {recurso === "disco" && (
        <div className="space-y-5">
          <header className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-[#1F1F2E] text-[17px] tracking-[-0.01em]">
              {t.titulo}
            </h3>
            {visibles.length > 0 && (
              <span className="rounded-full bg-[#FF6B3D]/12 px-3 py-1 font-medium text-[#C2410C] text-xs">
                {visibles.length}
              </span>
            )}
          </header>
          {visibles.length === 0 ? (
            sistemaVisible.length === 0 && (
              <p className="text-[#6B6B80] text-[15px]">{t.vacio}</p>
            )
          ) : (
            <>
              <ul className="grid gap-4 md:grid-cols-2">
                {visibles.map((rec) => (
                  <Elemento
                    key={rec.id}
                    rec={rec}
                    razon={
                      noDisponible[`recomendaciones[${rec.id}].consecuencias`]
                    }
                    marcada={marcadas.includes(rec.id)}
                    alMarcar={() => alternar(rec.id)}
                  />
                ))}
              </ul>
              <div className="flex justify-end">
                <Button
                  className="h-11 rounded-full bg-[#1C1C22] px-6 font-medium text-[15px] text-white transition hover:bg-[#33333D] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B3D] disabled:opacity-50"
                  disabled={marcadas.length === 0}
                  onClick={() => onMover(marcadas)}
                >
                  {t.mover_a_cuarentena}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
      {sistemaVisible.length > 0 && (
        <section aria-label={etSistema.titulo} className="space-y-5">
          <h3 className="font-semibold text-[#1F1F2E] text-[17px] tracking-[-0.01em]">
            {etSistema.titulo}
          </h3>
          <ul className="grid gap-4 md:grid-cols-2">
            {sistemaVisible.map((rec) => (
              <TarjetaSistema key={rec.id} rec={rec} />
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
