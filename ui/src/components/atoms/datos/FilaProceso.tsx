import { BarraUso } from "./BarraUso";

interface FilaProcesoProps {
  nombre: string;
  valor: number;
  cifra: string;
  color: string;
}

export function FilaProceso({ nombre, valor, cifra, color }: FilaProcesoProps) {
  return (
    <div className="grid min-h-11 grid-cols-[10px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-1">
      <svg aria-hidden="true" className="size-2.5" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill={color} /></svg>
      <BarraUso etiqueta={nombre} valor={valor} color={color} cifra={cifra} />
    </div>
  );
}
