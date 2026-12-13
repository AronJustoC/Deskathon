import { type ReactNode, useEffect, useId, useRef } from "react";
import { PANEL_CONFIRMACION, TARJETA_ITEM } from "@/componentes/controles";
import { Chip } from "@/componentes/Panel";
import { textos } from "@/textos/es";

export interface Resultado {
  tipo: "ok" | "error";
  mensaje: string;
}

export interface Seccion {
  etiqueta: string;
  texto: string;
}

interface Props {
  titulo: string;
  /** Línea secundaria junto al título (PID, uso, ruta). */
  subtitulo?: string;
  riesgo?: keyof typeof textos.recomendaciones.riesgo;
  /** Explicación del asistente: pares etiqueta/texto. */
  secciones: Seccion[];
  /** Contenido extra de este recurso (procesos relacionados, ruta…) bajo la explicación. */
  children?: ReactNode;
  /** Botones de acción: lo único que cambia entre disco, memoria y CPU. */
  acciones?: ReactNode;
  /** Resultado de la última acción sobre este elemento. */
  resultado?: Resultado | null;
}

/** Tarjeta de una propuesta del asistente; igual para disco, memoria y CPU. */
export function TarjetaAnalisis({
  titulo,
  subtitulo,
  riesgo,
  secciones,
  children,
  acciones,
  resultado,
}: Props) {
  return (
    <li className={`${TARJETA_ITEM} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h5 className="text-[17px] font-semibold leading-snug tracking-[-0.01em]">
          {titulo}
          {subtitulo && (
            <span className="ml-2 text-[14px] font-normal text-[#6B6B80]">
              {subtitulo}
            </span>
          )}
        </h5>
        {riesgo && (
          <Chip tono={riesgo === "alto" ? "atencion" : "bien"}>
            {textos.recomendaciones.riesgo[riesgo]}
          </Chip>
        )}
      </div>

      <dl className="space-y-2 text-[15px]">
        {secciones.map((s) => (
          <div key={s.etiqueta}>
            <dt className="font-semibold">{s.etiqueta}</dt>
            <dd className="text-[#4B4B5E]">{s.texto}</dd>
          </div>
        ))}
      </dl>

      {children}

      {acciones && <div className="flex flex-wrap gap-3">{acciones}</div>}

      {resultado && (
        <p
          role="status"
          className={
            resultado.tipo === "ok"
              ? "text-[15px] text-[#6B6B80]"
              : "text-[15px] text-[#B91C1C]"
          }
        >
          {resultado.mensaje}
        </p>
      )}
    </li>
  );
}

/**
 * Bloque de confirmación (consentimiento, cerrar, bajar prioridad): lleva el foco
 * al aparecer y se anuncia como diálogo de alerta.
 */
export function PanelConfirmacion({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  const tituloId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div
      ref={ref}
      role="alertdialog"
      aria-labelledby={tituloId}
      tabIndex={-1}
      className={`${PANEL_CONFIRMACION} space-y-3 text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B3D]`}
    >
      <p id={tituloId} className="font-semibold">
        {titulo}
      </p>
      {children}
    </div>
  );
}
