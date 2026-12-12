import {
  Area,
  AreaChart,
  CartesianGrid,
  Label,
  ResponsiveContainer,
  Tooltip,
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

const EJE = "#4B5563";
const REJILLA = "#D1D5DB";

export function Histograma({
  valores,
  colorFuerte,
  colorClaro,
  etiqueta,
  inicio,
  ahora,
}: Props) {
  const ultimo = valores.length - 1;
  const datos = valores.map((valor, i) => ({ i, valor }));
  return (
    <div role="img" aria-label={etiqueta} className="h-[200px] w-full">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 600, height: 200 }}
      >
        <AreaChart
          data={datos}
          margin={{ top: 12, right: 16, bottom: 18, left: 8 }}
          accessibilityLayer={false}
        >
          <CartesianGrid
            stroke={REJILLA}
            strokeDasharray="4 4"
            vertical
            horizontal
          />
          <XAxis
            dataKey="i"
            type="number"
            domain={[0, Math.max(ultimo, 1)]}
            ticks={ultimo > 0 ? [0, ultimo] : [0]}
            tickFormatter={(i: number) => (i === ultimo ? ahora : inicio)}
            tickLine={false}
            axisLine={{ stroke: EJE }}
            tick={{ fontSize: 12, fill: EJE }}
          >
            <Label
              value="tiempo"
              position="insideBottom"
              offset={-10}
              style={{ fontSize: 13, fontWeight: 600, fill: "#111827" }}
            />
          </XAxis>
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(v: number) => `${v}`}
            width={44}
            tickLine={false}
            axisLine={{ stroke: EJE }}
            tick={{ fontSize: 12, fill: EJE }}
          >
            <Label
              value="uso [%]"
              angle={-90}
              position="insideLeft"
              offset={0}
              style={{ fontSize: 13, fontWeight: 600, fill: "#111827" }}
            />
          </YAxis>
          <Tooltip
            formatter={(v) => [`${Number(v).toFixed(1)}%`, "uso"]}
            labelFormatter={() => ""}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E5E7EB",
              fontSize: 13,
            }}
          />
          <Area
            type="monotone"
            dataKey="valor"
            stroke={colorFuerte}
            strokeWidth={2}
            fill={colorClaro}
            fillOpacity={0.45}
            dot={false}
            activeDot={{ r: 4, fill: colorFuerte, stroke: "#FFFFFF" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
