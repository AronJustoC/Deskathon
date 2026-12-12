import type { Icon } from "@phosphor-icons/react";

interface Props {
  id: string;
  icono: Icon;
  titulo: string;
  descripcion: string;
}

/** Encabezado de zona: icono en bloque oscuro, título y una línea que explica la sección. */
export function ZonaCabecera({ id, icono: Icono, titulo, descripcion }: Props) {
  return (
    <header className="flex items-center gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#111827] text-white">
        <Icono aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 id={id} className="font-semibold text-[22px] tracking-[-0.02em]">
          {titulo}
        </h2>
        <p className="text-[15px] text-[#6B6B80]">{descripcion}</p>
      </div>
    </header>
  );
}
