export interface SegmentoDona {
  etiqueta: string;
  valor: number;
  color: string;
}

interface DonaLeyendaProps {
  segmentos: SegmentoDona[];
  total: string;
  subtitulo: string;
}

export function DonaLeyenda({ segmentos, total, subtitulo }: DonaLeyendaProps) {
  const suma = segmentos.reduce((acumulado, segmento) => acumulado + Math.max(0, segmento.valor), 0);
  const radio = 72;
  const circunferencia = 2 * Math.PI * radio;
  const segmentosConOffset = segmentos.map((segmento, indice) => {
    const usadosAntes = segmentos.slice(0, indice).reduce((acumulado, anterior) => acumulado + Math.max(0, anterior.valor), 0);
    return {
      segmento,
      offset: circunferencia * (1 - (suma ? usadosAntes / suma : 0)),
      longitud: suma ? (Math.max(0, segmento.valor) / suma) * circunferencia : 0,
    };
  });

  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg aria-label={`Uso total: ${total}, ${subtitulo}`} className="size-[200px] shrink-0" role="img" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r={radio} fill="none" stroke="#E5E7EB" strokeWidth="24" />
        {segmentosConOffset.map(({ segmento, offset, longitud }) => {
          return (
            <circle
              key={segmento.etiqueta}
              cx="100"
              cy="100"
              r={radio}
              fill="none"
              stroke={segmento.color}
              strokeDasharray={`${longitud} ${circunferencia}`}
              strokeDashoffset={offset}
              strokeWidth="24"
              transform="rotate(-90 100 100)"
            />
          );
        })}
        <text className="fill-[#111827] text-[18px] font-semibold" textAnchor="middle" x="100" y="96">{total}</text>
        <text className="fill-[#4B5563] text-[14px]" textAnchor="middle" x="100" y="119">{subtitulo}</text>
      </svg>
      <ul className="min-w-[180px] flex-1 space-y-3 text-sm text-[#4B5563]">
        {segmentos.map((segmento) => (
          <li className="flex items-center justify-between gap-4" key={segmento.etiqueta}>
            <span className="flex items-center gap-2">
              <svg aria-hidden="true" className="size-2.5 shrink-0" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill={segmento.color} /></svg>
              {segmento.etiqueta}
            </span>
            <span className="text-[#111827]">{segmento.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
