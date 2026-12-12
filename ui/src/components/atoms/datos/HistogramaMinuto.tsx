interface HistogramaMinutoProps {
  valores: number[];
  color: string;
}

const ANCHO = 1116;

export function HistogramaMinuto({ valores, color }: HistogramaMinutoProps) {
  const barras = Array.from({ length: 60 }, (_, index) => Math.min(100, Math.max(0, valores[index] ?? 0)));
  const ancho = ANCHO / barras.length;
  return (
    <div className="flex gap-2">
      <div aria-hidden="true" className="relative w-9 shrink-0 text-sm text-[#4B5563]">
        {[0, 50, 100].map((marca) => (
          <span key={marca} className="absolute left-0 -translate-y-1/2" style={{ top: `${((200 - marca * 1.8) / 220) * 100}%` }}>{marca}%</span>
        ))}
      </div>
      <svg aria-label="Uso por minuto, escala de 0 a 100 por ciento" className="min-w-0 flex-1" role="img" viewBox={`0 0 ${ANCHO} 220`}>
        {[0, 50, 100].map((marca) => {
          const y = 200 - marca * 1.8;
          return <line key={marca} stroke="#E5E7EB" strokeWidth="1" x1="0" x2={ANCHO} y1={y} y2={y} />;
        })}
        {barras.map((valor, index) => {
          const alto = (valor / 100) * 180;
          return (
            <rect
              key={index}
              x={index * ancho}
              y={200 - alto}
              width={ancho * 0.82}
              height={alto}
              rx="2"
              fill={color}
              opacity={index === barras.length - 1 ? 1 : 0.55}
            />
          );
        })}
      </svg>
    </div>
  );
}
