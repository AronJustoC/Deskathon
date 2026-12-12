interface AnilloPorcentajeProps {
  valor: number;
  color: string;
  etiqueta: string;
  className?: string;
}

export function AnilloPorcentaje({ valor, color, etiqueta, className = "size-20" }: AnilloPorcentajeProps) {
  const porcentaje = Math.min(100, Math.max(0, valor));
  const radio = 35;
  const circunferencia = 2 * Math.PI * radio;

  return (
    <svg
      aria-label={`${etiqueta}: ${Math.round(porcentaje)} %`}
      className={`${className} shrink-0`}
      role="img"
      viewBox="0 0 80 80"
    >
      <circle cx="40" cy="40" r={radio} fill="none" stroke="#E5E7EB" strokeWidth="10" />
      <circle
        cx="40"
        cy="40"
        r={radio}
        fill="none"
        stroke={color}
        strokeDasharray={circunferencia}
        strokeDashoffset={circunferencia * (1 - porcentaje / 100)}
        strokeLinecap="round"
        strokeWidth="10"
        transform="rotate(-90 40 40)"
      />
      <text x="40" y="45" textAnchor="middle" className="fill-[#111827] text-[14px] font-semibold">
        {Math.round(porcentaje)}%
      </text>
    </svg>
  );
}
