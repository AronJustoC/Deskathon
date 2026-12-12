import { useState } from "react";
import { mensajeDeError, renice } from "@/api/cliente";
import { Button } from "@/componentes/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/componentes/ui/popover";
import type { Recomendacion, RecomendacionSistema } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { textos } from "@/textos/es";

const t = textos.recomendaciones;

interface Props {
  recomendaciones: Recomendacion[];
  /** Recomendaciones de rendimiento; null o vacío oculta la sección. */
  sistema?: RecomendacionSistema[] | null;
  /** Mapa `no_disponible` del informe: da la razón cuando `consecuencias` es null. */
  noDisponible?: Record<string, string>;
  onMover: (ids: string[]) => void;
}

function Consecuencias({ rec, razon }: { rec: Recomendacion; razon?: string }) {
  const procesos = rec.consecuencias?.procesos_abiertos;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="link" size="sm">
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
    <li className="space-y-1 rounded-md border p-3">
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={marcada}
          onChange={alMarcar}
          aria-label={rec.beneficio_texto}
        />
        <span className="rounded bg-secondary px-2 py-0.5 text-xs">
          {t.riesgo[rec.riesgo]}
        </span>
      </div>
      <p>{rec.beneficio_texto}</p>
      <p className="text-muted-foreground text-sm">{rec.riesgo_texto}</p>
      <div className="flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          {abierto ? t.ocultar_detalle : t.ver_detalle}
        </Button>
        <Consecuencias rec={rec} razon={razon} />
      </div>
      {abierto && (
        <dl className="text-sm">
          <dt>{t.ruta}</dt>
          <dd>{rec.ruta}</dd>
          <dt>{t.tamano}</dt>
          <dd>{formatoBytes(rec.tamano_bytes)}</dd>
          <dt>{t.tipo_etiqueta}</dt>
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
        variant="outline"
        size="sm"
        disabled={estado.fase === "aplicando" || estado.fase === "aplicado"}
        onClick={() => void aplicar()}
      >
        {etiqueta}
      </Button>
      <p role="status" className="text-sm">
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
    <li className="space-y-2 rounded-[24px] bg-white p-4 text-[#111827] shadow-[0_12px_32px_rgb(0_0_0/8%)]">
      <h3 className="font-semibold">{tx.titulo}</h3>
      <p className="text-[#4B5563] text-sm">{tx.explicacion}</p>
      <p className="text-sm">
        {`${nombreMetrica}: ${etSistema.actual} ${formatoValor(rec.metrica, rec.valor)}, ${etSistema.umbral} ${formatoValor(rec.metrica, rec.umbral)}`}
        {rec.ventana_s !== null &&
          ` durante ${Math.max(1, Math.round(rec.ventana_s / 60))} min`}
      </p>
      {rec.proceso && (
        <p className="text-sm">{`${etSistema.proceso}: ${rec.proceso.nombre} (${rec.proceso.pid})`}</p>
      )}
      {rec.tipo === "proceso_zombi" && rec.pid_padre !== null && (
        <p className="text-sm">{`${etSistema.padre}: ${rec.pid_padre}`}</p>
      )}
      {rec.accion === "renice" ? (
        <AccionRenice id={rec.id} etiqueta={accion} />
      ) : rec.accion === "cerrar_proceso" ? null : (
        <p className="text-[#4B5563] text-sm">{accion}</p>
      )}
    </li>
  );
}

export function Recomendaciones({
  recomendaciones,
  sistema = null,
  noDisponible = {},
  onMover,
}: Props) {
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const alternar = (id: string) =>
    setMarcadas((m) =>
      m.includes(id) ? m.filter((x) => x !== id) : [...m, id],
    );

  return (
    <section>
      <h2>{t.titulo}</h2>
      {recomendaciones.length === 0 ? (
        <p>{t.vacio}</p>
      ) : (
        <>
          <ul className="space-y-2">
            {recomendaciones.map((rec) => (
              <Elemento
                key={rec.id}
                rec={rec}
                razon={noDisponible[`recomendaciones[${rec.id}].consecuencias`]}
                marcada={marcadas.includes(rec.id)}
                alMarcar={() => alternar(rec.id)}
              />
            ))}
          </ul>
          <Button
            disabled={marcadas.length === 0}
            onClick={() => onMover(marcadas)}
          >
            {t.mover_a_cuarentena}
          </Button>
        </>
      )}
      {sistema && sistema.length > 0 && (
        <section aria-label={etSistema.titulo} className="mt-6 space-y-3">
          <h2>{etSistema.titulo}</h2>
          <ul className="space-y-3">
            {sistema.map((rec) => (
              <TarjetaSistema key={rec.id} rec={rec} />
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
