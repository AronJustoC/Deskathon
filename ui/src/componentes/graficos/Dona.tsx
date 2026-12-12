import type { ReactNode } from "react";
import { Cell, Pie, PieChart } from "recharts";

export type Sector = { nombre: string; valor: number; color: string };

type Props = {
  sectores: Sector[];
  etiqueta: string;
  tamano?: number;
  children?: ReactNode;
};

export function Dona({ sectores, etiqueta, tamano = 160, children }: Props) {
  const radio = tamano / 2;
  return (
    <div
      className="relative shrink-0"
      style={{ width: tamano, height: tamano }}
    >
      <div role="img" aria-label={etiqueta}>
        <PieChart width={tamano} height={tamano} accessibilityLayer={false}>
          <Pie
            data={sectores}
            dataKey="valor"
            nameKey="nombre"
            innerRadius={radio * 0.65}
            outerRadius={radio}
            startAngle={90}
            endAngle={-270}
            stroke="none"
            isAnimationActive={false}
          >
            {sectores.map((s) => (
              <Cell key={s.nombre} fill={s.color} />
            ))}
          </Pie>
        </PieChart>
      </div>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
