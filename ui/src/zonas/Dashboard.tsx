import type { ReactNode } from "react";
import { Sparkline } from "@/componentes/Sparkline";
import { Button } from "@/componentes/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/componentes/ui/card";
import type { ReportV1 } from "../contrato/report_v1";
import { formatoBytes, formatoFecha } from "../formato";
import { textos } from "../textos/es";

const t = textos.dashboard;
const TOP = 5;

type Props = {
  informe: ReportV1;
  /** Lecturas anteriores, de la más vieja a la más nueva, para los sparklines. */
  historial?: ReportV1[];
  onAnalizar: () => void;
  analizando?: boolean;
};

function porcentajeRam(r: ReportV1): number | null {
  const { usado_bytes, total_bytes } = r.ram ?? {};
  if (usado_bytes == null || !total_bytes) return null;
  return (usado_bytes / total_bytes) * 100;
}

function Tarjeta({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">{children}</CardContent>
    </Card>
  );
}

function NoDisponible({ razon }: { razon?: string }) {
  return (
    <p className="text-sm text-muted-foreground">
      {t.no_disponible}
      {razon ? `: ${razon}` : ""}
    </p>
  );
}

export function Dashboard({
  informe,
  historial = [],
  onAnalizar,
  analizando = false,
}: Props) {
  const { cpu, ram, disco, procesos, no_disponible: razones } = informe;
  const lecturas = historial.length > 0 ? historial : [informe];
  const serieCpu = lecturas.flatMap((r) => r.cpu?.porcentaje ?? []);
  const serieRam = lecturas.flatMap((r) => porcentajeRam(r) ?? []);
  const top = procesos?.top?.slice(0, TOP);

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{t.titulo}</h2>
          <p className="text-sm text-muted-foreground">
            {t.ultima_lectura}:{" "}
            <time data-testid="lectura-hora" dateTime={informe.generado_en}>
              {formatoFecha(informe.generado_en)}
            </time>
          </p>
        </div>
        <Button onClick={onAnalizar} disabled={analizando}>
          {analizando ? t.analizando : t.analizar}
        </Button>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta titulo={t.cpu}>
          {cpu?.porcentaje == null ? (
            <NoDisponible razon={razones["cpu.porcentaje"] ?? razones.cpu} />
          ) : (
            <p className="text-2xl font-semibold">
              {cpu.porcentaje.toFixed(1)}%
            </p>
          )}
          <Sparkline valores={serieCpu} etiqueta={t.cpu} />
        </Tarjeta>

        <Tarjeta titulo={t.ram}>
          {ram?.usado_bytes == null || ram.total_bytes == null ? (
            <NoDisponible razon={razones.ram} />
          ) : (
            <p className="text-2xl font-semibold">
              {formatoBytes(ram.usado_bytes)} / {formatoBytes(ram.total_bytes)}
            </p>
          )}
          <Sparkline valores={serieRam} etiqueta={t.ram} />
        </Tarjeta>

        <Tarjeta titulo={t.disco}>
          {disco?.libre_bytes == null || disco.total_bytes == null ? (
            <NoDisponible razon={razones.disco} />
          ) : (
            <>
              <p className="text-2xl font-semibold">
                {formatoBytes(disco.libre_bytes)} /{" "}
                {formatoBytes(disco.total_bytes)}
              </p>
              {disco.punto_montaje && (
                <p className="text-sm text-muted-foreground">
                  {disco.punto_montaje}
                </p>
              )}
            </>
          )}
        </Tarjeta>

        <Tarjeta titulo={t.procesos}>
          {procesos?.total == null ? (
            <NoDisponible razon={razones.procesos} />
          ) : (
            <p className="text-2xl font-semibold">{procesos.total}</p>
          )}
          {top && (
            <ul className="space-y-1 text-sm">
              {top.map((p) => (
                <li key={p.pid} className="flex justify-between gap-2">
                  <span>{p.nombre}</span>
                  <span className="text-muted-foreground">
                    {p.cpu_porcentaje?.toFixed(1) ?? "—"}% ·{" "}
                    {formatoBytes(p.memoria_bytes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>
    </section>
  );
}
