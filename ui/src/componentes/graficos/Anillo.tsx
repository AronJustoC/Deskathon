import type { ReactNode } from "react";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";

type Props = {
  porcentaje: number | null;
  color: string;
  pista: string;
  etiqueta: string;
  tamano?: number;
  children?: ReactNode;
};

export function Anillo({
  porcentaje,
  color,
  pista,
  etiqueta,
  tamano = 64,
  children,
}: Props) {
  return (
    <div
      className="relative shrink-0"
      style={{ width: tamano, height: tamano }}
    >
      <div role="img" aria-label={etiqueta}>
        <RadialBarChart
          width={tamano}
          height={tamano}
          data={[{ valor: porcentaje ?? 0 }]}
          innerRadius="72%"
          outerRadius="100%"
          barSize={10}
          startAngle={90}
          endAngle={-270}
          accessibilityLayer={false}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar
            dataKey="valor"
            background={{ fill: pista }}
            fill={color}
            cornerRadius={999}
            isAnimationActive={false}
          />
        </RadialBarChart>
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[14px] font-semibold tabular-nums">
        {children}
      </div>
    </div>
  );
}
