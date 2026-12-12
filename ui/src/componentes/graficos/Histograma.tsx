import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

type Props = {
  /** Porcentajes 0–100, de la lectura más vieja a la más nueva. */
  valores: number[];
  colorFuerte: string;
  colorClaro: string;
  etiqueta: string;
  inicio: string;
  ahora: string;
};

export function Histograma({
  valores,
  colorFuerte,
  colorClaro,
  etiqueta,
  inicio,
  ahora,
}: Props) {
  const ultimo = valores.length - 1;
  const datos = valores.map((v, i) => ({
    i,
    anterior: i < ultimo ? v : null,
    actual: i === ultimo ? v : null,
  }));
  return (
    <div role="img" aria-label={etiqueta} className="h-[180px] w-full">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 600, height: 180 }}
      >
        <BarChart
          data={datos}
          margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
          barCategoryGap={2}
          accessibilityLayer={false}
        >
          <CartesianGrid vertical={false} stroke="#EEF0F3" />
          <XAxis
            dataKey="i"
            ticks={ultimo > 0 ? [0, ultimo] : [0]}
            tickFormatter={(i: number) => (i === ultimo ? ahora : inicio)}
            tickLine={false}
            axisLine={false}
            interval={0}
            tick={{ fontSize: 12, fill: "#4B5563" }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickFormatter={(v: number) => `${v}%`}
            width={40}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "#4B5563" }}
          />
          <Bar
            dataKey="anterior"
            stackId="consumo"
            fill={colorClaro}
            radius={2}
            isAnimationActive={false}
          />
          <Bar
            dataKey="actual"
            stackId="consumo"
            fill={colorFuerte}
            radius={2}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
