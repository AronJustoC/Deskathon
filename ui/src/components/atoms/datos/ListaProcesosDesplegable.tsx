import { FilaProceso } from "./FilaProceso";

export interface Proceso {
  nombre: string;
  valor: number;
  cifra: string;
  color: string;
}

interface ListaProcesosDesplegableProps {
  procesos: Proceso[];
}

export function ListaProcesosDesplegable({ procesos }: ListaProcesosDesplegableProps) {
  const visibles = procesos.slice(0, 4);
  const ocultos = procesos.slice(4);
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {visibles.map((proceso) => <li key={proceso.nombre}><FilaProceso {...proceso} /></li>)}
      </ul>
      {ocultos.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-full border border-(--texto-2) px-4 text-sm font-medium text-[#111827] [&::-webkit-details-marker]:hidden">
            Ver todos los procesos
            <svg aria-hidden="true" className="size-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24">
              <path d="m6 9 6 6 6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </summary>
          <ul className="mt-3 space-y-2">
            {ocultos.map((proceso) => <li key={proceso.nombre}><FilaProceso {...proceso} /></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
