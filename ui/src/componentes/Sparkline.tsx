const MAX_LECTURAS = 60;
const ANCHO = 120;
const ALTO = 32;

type Props = {
  valores: number[];
  /** Valor que toca el borde superior. Por defecto 100 (porcentajes). */
  maximo?: number;
  etiqueta?: string;
};

// D7: sparkline propio, sin librería. Dibuja las últimas 60 lecturas.
export function Sparkline({ valores, maximo = 100, etiqueta }: Props) {
  const ultimas = valores.slice(-MAX_LECTURAS);
  const paso = ultimas.length > 1 ? ANCHO / (ultimas.length - 1) : 0;
  const puntos = ultimas
    .map((v, i) => {
      const y = ALTO - (Math.min(Math.max(v, 0), maximo) / maximo) * ALTO;
      return `${(i * paso).toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      className="h-8 w-full text-primary"
      role="img"
      aria-label={etiqueta}
      preserveAspectRatio="none"
    >
      {ultimas.length > 0 && (
        <polyline
          points={puntos}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
