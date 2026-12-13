import type { ReactNode } from "react";
import { analizarConHarness, cancelarAnalisis } from "@/api/cliente";
import { CabeceraAnalisis } from "@/componentes/analisis/CabeceraAnalisis";
import { ListaAnalisis } from "@/componentes/analisis/ListaAnalisis";
import {
  type Seccion,
  TarjetaAnalisis,
} from "@/componentes/analisis/TarjetaAnalisis";
import { useAnalisis } from "@/componentes/analisis/useAnalisis";
import { BOTON_PRIMARIO } from "@/componentes/controles";
import { EstadoPanel } from "@/componentes/Panel";
import { Button } from "@/componentes/ui/button";
import type { PropuestaAgente } from "@/contrato/analisis_v1";
import type { Recomendacion, RecomendacionSistema } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { textos } from "@/textos/es";
import { AccionRenice } from "./Recomendaciones";

const t = textos.analisis;

interface Props {
  /** Recomendaciones de rendimiento del informe: solo las de renice se aprueban aquí. */
  sistema?: RecomendacionSistema[] | null;
  /** Recomendaciones de archivos: dan ruta, tamaño y riesgo a las propuestas de cuarentena. */
  recomendaciones?: Recomendacion[] | null;
  /** Abre la aprobación con los ids del plan (cuarentena); reutiliza el diálogo. */
  onEjecutarPlan?: (ids: string[]) => void;
}

function TarjetaPropuesta({
  propuesta: p,
  sistema,
  recomendaciones,
  onEjecutarPlan,
}: {
  propuesta: PropuestaAgente;
  sistema: RecomendacionSistema[];
  recomendaciones: Recomendacion[];
  onEjecutarPlan?: (ids: string[]) => void;
}) {
  const archivo = recomendaciones.find((r) => r.id === p.recomendacion_id);
  const rendimiento = sistema.find((r) => r.id === p.recomendacion_id);
  const proceso = rendimiento?.proceso;
  const secciones: Seccion[] = [
    { etiqueta: t.por_que, texto: p.justificacion },
  ];
  if (archivo)
    secciones.push({
      etiqueta: textos.recomendaciones.ruta,
      texto: archivo.ruta,
    });

  // Lo único propio de disco: qué botón de acción lleva cada propuesta.
  let acciones: ReactNode = (
    <p className="text-[#6B6B80] text-[15px]">{t.solo_lectura}</p>
  );
  if (p.accion === "mover_a_cuarentena") {
    // El servidor valida el plan al abrir la aprobación; aquí solo se solicita.
    acciones = onEjecutarPlan && (
      <Button
        className={BOTON_PRIMARIO}
        onClick={() => onEjecutarPlan([p.recomendacion_id])}
      >
        {textos.recomendaciones.mover_a_cuarentena}
      </Button>
    );
  } else if (p.accion === "renice" && rendimiento) {
    acciones = (
      <AccionRenice id={p.recomendacion_id} etiqueta={t.aprobar_renice} />
    );
  }

  return (
    <TarjetaAnalisis
      titulo={`${p.orden}. ${textos.recomendaciones.sistema.acciones[p.accion]}`}
      subtitulo={
        archivo
          ? formatoBytes(archivo.tamano_bytes)
          : proceso
            ? `${proceso.nombre} · PID ${proceso.pid}`
            : undefined
      }
      riesgo={(archivo ?? rendimiento)?.riesgo}
      secciones={secciones}
      acciones={acciones}
    />
  );
}

/** Análisis con asistente de disco: mismas cabecera, lista y tarjetas que memoria y CPU. */
export function AnalisisAgente({
  sistema,
  recomendaciones,
  onEjecutarPlan,
}: Props) {
  const control = useAnalisis<PropuestaAgente[]>({
    clave: "disco",
    ejecutar: analizarConHarness,
    cancelar: cancelarAnalisis,
  });
  const { estado } = control;
  const propuestas = estado.fase === "listo" ? estado.resultado : [];

  // Plan: los archivos que el agente propone mover a cuarentena (ids de disco).
  const planIds = propuestas
    .filter((p) => p.accion === "mover_a_cuarentena")
    .map((p) => p.recomendacion_id);

  return (
    <section aria-label={t.titulo} className="space-y-5">
      <CabeceraAnalisis control={control} ayudaError={t.error_fallback} />

      {(estado.fase === "libre" || estado.fase === "cancelado") && (
        <EstadoPanel tipo="vacio" mensaje={t.sin_analisis_disco} />
      )}

      {estado.fase === "listo" && (
        <ListaAnalisis
          total={propuestas.length}
          accionesLista={
            planIds.length > 1 &&
            onEjecutarPlan && (
              <Button
                className={BOTON_PRIMARIO}
                onClick={() => onEjecutarPlan(planIds)}
              >
                {`${t.ejecutar_plan} (${planIds.length})`}
              </Button>
            )
          }
        >
          {propuestas.map((p) => (
            <TarjetaPropuesta
              key={`${p.orden}-${p.recomendacion_id}`}
              propuesta={p}
              sistema={sistema ?? []}
              recomendaciones={recomendaciones ?? []}
              onEjecutarPlan={onEjecutarPlan}
            />
          ))}
        </ListaAnalisis>
      )}
    </section>
  );
}
