import {
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  BotonAnalizar,
  Pastillas,
} from "@/componentes/controles";
import { EstadoPanel } from "@/componentes/Panel";
import { Button } from "@/componentes/ui/button";
import { textos } from "@/textos/es";
import { PanelConfirmacion } from "./TarjetaAnalisis";
import type { ControlAnalisis } from "./useAnalisis";

const t = textos.analisis;

/**
 * Cabecera del análisis con asistente: selector de asistente, botón Analizar,
 * consentimiento, progreso (aria-live) y errores. La misma para disco, memoria y CPU.
 */
export function CabeceraAnalisis({
  control,
  ayudaError,
}: {
  control: ControlAnalisis;
  /** Qué hacer si el análisis falla (p. ej. usar las sugerencias por reglas). */
  ayudaError?: string;
}) {
  const { harnesses, elegido, estado } = control;
  return (
    <header className="space-y-4">
      <h3 className="text-[17px] font-semibold tracking-[-0.01em]">
        {t.titulo}
      </h3>

      {harnesses === null ? (
        <EstadoPanel tipo="cargando" mensaje={t.cargando_asistentes} />
      ) : harnesses.length === 0 ? (
        <EstadoPanel tipo="vacio" mensaje={t.sin_disponibles} />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <span aria-hidden="true" className="text-[15px] text-[#6B6B80]">
            {t.harness}
          </span>
          <Pastillas
            etiqueta={t.harness}
            opciones={harnesses.map((h) => ({
              valor: h.nombre,
              texto: h.nombre,
            }))}
            valor={elegido}
            onElegir={control.elegir}
          />
          <BotonAnalizar
            analizando={estado.fase === "analizando"}
            disabled={!elegido || estado.fase === "consentir"}
            onClick={control.pedir}
          />
        </div>
      )}

      {estado.fase === "consentir" && (
        <PanelConfirmacion titulo={t.consentimiento_titulo}>
          <p>{`${t.consentimiento_aviso} ${elegido}.`}</p>
          <div className="flex flex-wrap gap-3">
            <Button className={BOTON_PRIMARIO} onClick={control.aceptar}>
              {t.aceptar}
            </Button>
            <Button
              className={BOTON_SECUNDARIO}
              onClick={control.cancelarConsentimiento}
            >
              {t.cancelar}
            </Button>
          </div>
        </PanelConfirmacion>
      )}

      {/* Región viva siempre montada: los lectores de pantalla anuncian cada cambio. */}
      <div
        role="status"
        aria-live="polite"
        className="text-[15px] text-[#6B6B80] empty:hidden"
      >
        {estado.fase === "analizando" && t.analizando_ayuda}
        {estado.fase === "listo" && t.listo}
        {estado.fase === "cancelado" && t.cancelado}
      </div>

      {(estado.fase === "error" || estado.fase === "vencido") && (
        <div className="space-y-1">
          <EstadoPanel
            tipo="error"
            titulo={estado.fase === "error" ? t.error : t.vencido}
            razon={estado.mensaje}
          />
          {estado.fase === "error" && ayudaError && (
            <p className="text-[15px] text-[#6B6B80]">{ayudaError}</p>
          )}
        </div>
      )}
    </header>
  );
}
