import { Pastillas } from "@/componentes/controles";
import type { Recurso } from "@/lib/recursos";
import { textos } from "@/textos/es";

const OPCIONES = (["disco", "ram", "cpu"] as const).map((valor) => ({
  valor,
  texto: textos.liberar.recurso[valor],
}));

/** Recurso compartido entre páginas: lo elegido aquí se ve en las demás. */
export function SelectorRecurso({
  recurso,
  onElegir,
}: {
  recurso: Recurso;
  onElegir: (r: Recurso) => void;
}) {
  return (
    <Pastillas
      etiqueta={textos.liberar.selector}
      opciones={OPCIONES}
      valor={recurso}
      onElegir={onElegir}
    />
  );
}
