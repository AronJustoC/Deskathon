import { useState } from "react";
import { Button } from "@/componentes/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/componentes/ui/popover";
import type { Recomendacion } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { textos } from "@/textos/es";

const t = textos.recomendaciones;

interface Props {
  recomendaciones: Recomendacion[];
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

export function Recomendaciones({
  recomendaciones,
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
    </section>
  );
}
