import { TARJETA_ZONA } from "@/componentes/controles";
import type { QuarantineSalida } from "@/contrato/api_v1";
import { textos } from "@/textos/es";
import { Cuarentena } from "@/zonas/Cuarentena";

interface Props {
  datos: QuarantineSalida | null;
  /** Texto "antes → después" del último cambio; null si no hubo. */
  cambio: string | null;
  /** Se llama tras restaurar, eliminar o vaciar. */
  onCambio: () => void;
}

/** Sección de cuarentena de Disco: no conoce otros recursos ni la app. */
export function CuarentenaDisco({ datos, cambio, onCambio }: Props) {
  return (
    <section aria-labelledby="zona-cuarentena" className="space-y-4 pt-4">
      <header className="space-y-1">
        <h3
          id="zona-cuarentena"
          className="font-semibold text-[#1F1F2E] text-[17px] tracking-[-0.01em]"
        >
          {textos.cuarentena.titulo}
        </h3>
        <p className="text-[#6B6B80] text-[15px]">
          {textos.liberar.cuarentena_desc}
        </p>
      </header>
      {cambio && (
        <p role="status" aria-live="polite">
          {`${textos.aprobacion.antes_despues}: ${cambio}`}
        </p>
      )}
      <div className={TARJETA_ZONA}>
        <Cuarentena datos={datos} onCambio={onCambio} />
      </div>
    </section>
  );
}
