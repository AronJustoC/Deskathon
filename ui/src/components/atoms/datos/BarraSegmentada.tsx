export interface TramoBarra {
  etiqueta: string;
  valor: number;
  color: string;
}

interface BarraSegmentadaProps {
  tramos: TramoBarra[];
}

export function BarraSegmentada({ tramos }: BarraSegmentadaProps) {
  const total = tramos.reduce((suma, tramo) => suma + Math.max(0, tramo.valor), 0);
  const tramosConPosicion = tramos.map((tramo, indice) => ({
    tramo,
    x: total ? (tramos.slice(0, indice).reduce((suma, anterior) => suma + Math.max(0, anterior.valor), 0) / total) * 100 : 0,
    ancho: total ? (Math.max(0, tramo.valor) / total) * 100 : 0,
  }));
  return (
    <div className="space-y-3">
      <svg aria-label={tramosConPosicion.map(({ tramo, ancho }) => `${tramo.etiqueta}: ${Math.round(ancho)} %`).join(", ")} className="h-2.5 w-full" preserveAspectRatio="none" role="img" viewBox="0 0 100 10">
        <rect width="100" height="10" rx="5" fill="#E5E7EB" />
        {tramosConPosicion.map(({ tramo, x, ancho }) => (
          <rect key={tramo.etiqueta} x={x} width={ancho} height="10" fill={tramo.color} />
        ))}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#4B5563]">
        {tramos.map((tramo) => (
          <li className="flex items-center gap-2" key={tramo.etiqueta}>
            <svg aria-hidden="true" className="size-2.5 shrink-0" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill={tramo.color} /></svg>
            <span>{tramo.etiqueta}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
