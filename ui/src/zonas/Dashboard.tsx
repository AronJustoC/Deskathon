import { type ReactNode, useState } from "react";
import { Anillo } from "@/componentes/graficos/Anillo";
import { Dona } from "@/componentes/graficos/Dona";
import { Histograma } from "@/componentes/graficos/Histograma";
import { COLOR, COLOR_ANTERIOR, PISTA } from "@/componentes/graficos/paleta";
import {
  detalleRecurso,
  porcentajeRecurso,
  RECURSOS,
  type Recurso,
  repartoRecurso,
  UMBRAL_ATENCION,
} from "@/lib/recursos";
import { cn } from "@/lib/utils";
import type { ReportV1 } from "../contrato/report_v1";
import { formatoBytes, formatoFecha } from "../formato";
import { textos } from "../textos/es";

const t = textos.dashboard;
const TOP_VISIBLES = 4;
const MAX_LECTURAS = 60;

type Props = {
  informe: ReportV1;
  /** Lecturas anteriores, de la más vieja a la más nueva, para el histograma. */
  historial?: ReportV1[];
  onAnalizar: () => void;
  analizando?: boolean;
  enVivo?: boolean;
};

const NOMBRE: Record<Recurso, string> = {
  ram: t.ram,
  cpu: t.cpu,
  disco: t.disco,
};

function Panel({
  className,
  children,
  id,
}: {
  className?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "rounded-3xl border border-white/60 bg-white/90 p-6 shadow-[0_12px_32px_rgb(0_0_0/0.08)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function Chip({
  tono,
  children,
}: {
  tono: "bien" | "atencion" | "neutro" | "blanco";
  children: ReactNode;
}) {
  const estilos = {
    bien: "border-[#22C55E] bg-[#E6F4EC] text-[#15803D]",
    atencion: "border-[#B7791F] bg-[#FFF4D6] text-[#7A4E0B]",
    neutro: "border-[#6B7280] bg-white text-[#111827]",
    blanco: "border-white bg-white/20 text-white",
  }[tono];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[14px] font-medium",
        estilos,
      )}
    >
      {children}
    </span>
  );
}

function Barra({ porcentaje, color }: { porcentaje: number; color: string }) {
  return (
    <div className="h-3 w-full rounded-full bg-[#E5E7EB]">
      <div
        className="h-3 rounded-full"
        style={{
          width: `${Math.min(Math.max(porcentaje, 0), 100)}%`,
          background: color,
        }}
      />
    </div>
  );
}

function NoDisponible({ razon }: { razon?: string }) {
  return (
    <p className="text-[15px] text-[#4B5563]">
      {t.no_disponible}
      {razon ? `: ${razon}` : ""}
    </p>
  );
}

function razonDe(informe: ReportV1, recurso: Recurso): string | undefined {
  const r = informe.no_disponible;
  return recurso === "cpu" ? (r["cpu.porcentaje"] ?? r.cpu) : r[recurso];
}

function Titular({
  porcentajes,
}: {
  porcentajes: Record<Recurso, number | null>;
}) {
  const critico = RECURSOS.filter(
    (r) => (porcentajes[r] ?? 0) >= UMBRAL_ATENCION,
  ).sort((a, b) => (porcentajes[b] ?? 0) - (porcentajes[a] ?? 0))[0];
  return (
    <h2 className="text-[32px] leading-tight font-normal text-[#111827]">
      {critico ? (
        <>
          {t.titular_pero}
          <strong className="font-semibold">{t.atencion_frase[critico]}</strong>
        </>
      ) : (
        <>
          {t.titular_bien}
          <strong className="font-semibold">{t.titular_bien_fuerte}</strong>
        </>
      )}
    </h2>
  );
}

function TarjetaRecurso({
  recurso,
  informe,
  activa,
  onElegir,
}: {
  recurso: Recurso;
  informe: ReportV1;
  activa: boolean;
  onElegir: () => void;
}) {
  const pct = porcentajeRecurso(informe, recurso);
  const detalle = detalleRecurso(informe, recurso);
  const atencion = (pct ?? 0) >= UMBRAL_ATENCION;
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-4 rounded-3xl border p-5 shadow-[0_12px_32px_rgb(0_0_0/0.08)] focus-within:ring-2 focus-within:ring-[#1D4ED8] focus-within:ring-offset-2",
        activa
          ? "border-transparent text-white"
          : "border-white/60 bg-white/90 text-[#111827]",
      )}
      style={activa ? { background: COLOR[recurso] } : undefined}
    >
      <input
        type="radio"
        name="recurso"
        value={recurso}
        checked={activa}
        onChange={onElegir}
        className="sr-only"
      />
      <div className="flex items-center gap-4">
        <Anillo
          porcentaje={pct}
          color={activa ? "#FFFFFF" : COLOR[recurso]}
          pista={activa ? "rgb(255 255 255 / 0.3)" : PISTA}
          etiqueta={
            pct == null
              ? `${NOMBRE[recurso]}: ${t.no_disponible}`
              : `${NOMBRE[recurso]}: ${pct.toFixed(1)}%`
          }
        >
          {pct == null ? "—" : `${Math.round(pct)}%`}
        </Anillo>
        <div className="min-w-0">
          <p className="text-[17px] font-semibold">{NOMBRE[recurso]}</p>
          {pct == null ? (
            <p className="text-[14px]">
              {t.no_disponible}
              {razonDe(informe, recurso)
                ? `: ${razonDe(informe, recurso)}`
                : ""}
            </p>
          ) : (
            detalle && <p className="text-[14px]">{detalle}</p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {pct != null &&
          (atencion ? (
            <Chip tono={activa ? "blanco" : "atencion"}>{t.chip_atencion}</Chip>
          ) : (
            <Chip tono={activa ? "blanco" : "bien"}>{t.chip_bien}</Chip>
          ))}
        {activa && <Chip tono="blanco">{t.chip_viendo}</Chip>}
      </div>
    </label>
  );
}

function Procesos({
  informe,
  recurso,
  enVivo,
}: {
  informe: ReportV1;
  recurso: Recurso;
  enVivo: boolean;
}) {
  const [todos, setTodos] = useState(false);
  const top = informe.procesos?.top ?? null;
  const maximo = Math.max(
    1,
    ...(top ?? []).map((v) =>
      recurso === "cpu" ? (v.cpu_porcentaje ?? 0) : (v.memoria_bytes ?? 0),
    ),
  );
  const visibles = todos ? top : top?.slice(0, TOP_VISIBLES);

  let cuerpo: ReactNode;
  if (recurso === "disco") {
    cuerpo = <NoDisponible />;
  } else if (!visibles || visibles.length === 0) {
    cuerpo = <p className="text-[15px] text-[#4B5563]">{t.sin_procesos}</p>;
  } else {
    cuerpo = (
      <ul className="space-y-3">
        {visibles.map((p) => {
          const bruto =
            recurso === "cpu"
              ? (p.cpu_porcentaje ?? null)
              : (p.memoria_bytes ?? null);
          const valor = bruto == null ? null : (bruto / maximo) * 100;
          const texto =
            recurso === "cpu"
              ? p.cpu_porcentaje == null
                ? "—"
                : `${p.cpu_porcentaje.toFixed(1)}%`
              : formatoBytes(p.memoria_bytes);
          return (
            <li key={p.pid} className="space-y-1">
              <div className="flex justify-between gap-2 text-[15px]">
                <span className="truncate font-medium">{p.nombre}</span>
                <span className="text-[#4B5563]">{texto}</span>
              </div>
              <Barra porcentaje={valor ?? 0} color={COLOR[recurso]} />
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Panel className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <h4 className="text-[17px] font-semibold">{t.usando[recurso]}</h4>
        {enVivo && (
          <span className="inline-flex shrink-0 items-center gap-2 text-[14px] text-[#4B5563]">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-[#15803D] motion-safe:animate-pulse"
            />
            {t.en_vivo}
          </span>
        )}
      </div>
      {cuerpo}
      {recurso !== "disco" && top && top.length > TOP_VISIBLES && (
        <button
          type="button"
          aria-expanded={todos}
          onClick={() => setTodos((v) => !v)}
          className="text-[15px] font-medium underline underline-offset-4"
        >
          {`${todos ? t.ver_menos_procesos : t.ver_mas_procesos} (${top.length})`}
        </button>
      )}
    </Panel>
  );
}

function Reparto({
  informe,
  recurso,
}: {
  informe: ReportV1;
  recurso: Recurso;
}) {
  const reparto = repartoRecurso(informe, recurso);
  return (
    <Panel className="space-y-4">
      <h4 className="text-[17px] font-semibold">{t.reparto[recurso]}</h4>
      {reparto == null ? (
        <NoDisponible />
      ) : (
        <>
          <div className="flex justify-center">
            <Dona
              etiqueta={`${t.reparto[recurso]}: ${t.usado} ${reparto.textoUsado}, ${t.libre} ${reparto.textoLibre}`}
              sectores={[
                {
                  nombre: t.usado,
                  valor: reparto.usado,
                  color: COLOR[recurso],
                },
                { nombre: t.libre, valor: reparto.libre, color: PISTA },
              ]}
            >
              <span className="text-[20px] font-semibold">
                {reparto.textoLibre}
              </span>
              <span className="text-[14px] text-[#4B5563]">{t.libre}</span>
            </Dona>
          </div>
          <ul className="space-y-1 text-[15px]">
            <li className="flex justify-between">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ background: COLOR[recurso] }}
                />
                {t.usado}
              </span>
              <span>{reparto.textoUsado}</span>
            </li>
            <li className="flex justify-between">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full bg-[#E5E7EB]"
                />
                {t.libre}
              </span>
              <span>{reparto.textoLibre}</span>
            </li>
          </ul>
        </>
      )}
      <p className="text-[14px] text-[#4B5563]">
        {t.desglose}: {t.no_disponible}
      </p>
    </Panel>
  );
}

function Recomendacion({ informe }: { informe: ReportV1 }) {
  const recs = informe.recomendaciones ?? [];
  const total = recs.reduce((suma, r) => suma + r.tamano_bytes, 0);
  const disco = informe.disco;
  const hayDisco = disco?.libre_bytes != null && !!disco.total_bytes;
  const libreAhora = hayDisco ? (disco.libre_bytes ?? 0) : 0;
  const totalDisco = disco?.total_bytes ?? 0;
  return (
    <Panel className="flex flex-col gap-4">
      <h4 className="text-[17px] font-semibold">{t.recomendamos}</h4>
      {recs.length === 0 ? (
        <p className="text-[15px] text-[#4B5563]">{t.nada_que_liberar}</p>
      ) : (
        <>
          <p className="text-[20px] font-semibold">
            {`${t.puedes_liberar} ${formatoBytes(total)}`}
          </p>
          <p className="text-[15px] text-[#4B5563]">
            {`${recs.length} ${t.elementos}`}
          </p>
          {hayDisco && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[14px]">
                  <span>{t.libre_ahora}</span>
                  <span>{formatoBytes(libreAhora)}</span>
                </div>
                <Barra
                  porcentaje={(libreAhora / totalDisco) * 100}
                  color={COLOR.disco}
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[14px]">
                  <span>{t.libre_despues}</span>
                  <span>{formatoBytes(libreAhora + total)}</span>
                </div>
                <Barra
                  porcentaje={((libreAhora + total) / totalDisco) * 100}
                  color="#22C55E"
                />
              </div>
            </div>
          )}
          <a
            href="#recomendaciones"
            className="mt-auto inline-flex h-11 items-center justify-center rounded-full bg-[#111827] px-6 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {t.ver_recomendaciones}
          </a>
        </>
      )}
    </Panel>
  );
}

function TarjetasAccion({ informe }: { informe: ReportV1 }) {
  const recs = informe.recomendaciones ?? [];
  const tipos = ["cache", "instalador", "archivo_grande"] as const;
  return (
    <>
      {tipos.map((tipo) => {
        const grupo = recs.filter((r) => r.tipo === tipo);
        const suma = grupo.reduce((s, r) => s + r.tamano_bytes, 0);
        const seguro = grupo.every((r) => r.riesgo === "bajo");
        return (
          <Panel key={tipo} className="flex flex-col gap-3">
            {grupo.length > 0 && (
              <div>
                <Chip tono={seguro ? "bien" : "atencion"}>
                  {seguro ? t.seguro : t.revisar}
                </Chip>
              </div>
            )}
            <h4 className="text-[17px] font-semibold">
              {textos.recomendaciones.tipo[tipo]}
            </h4>
            <p className="text-[32px] leading-none font-semibold">
              {grupo.length === 0 ? t.sin_elementos : formatoBytes(suma)}
            </p>
            {grupo.length > 0 && (
              <a
                href="#recomendaciones"
                className="mt-auto inline-flex h-11 items-center justify-center rounded-full border border-[#6B7280] bg-white px-6 text-[15px] font-medium text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                {textos.recomendaciones.ver_detalle}
              </a>
            )}
          </Panel>
        );
      })}
      <Panel className="flex flex-col gap-3 bg-[#F5F5F5]">
        <h4 className="text-[17px] font-semibold">
          {textos.cuarentena.titulo}
        </h4>
        <p className="text-[32px] leading-none font-semibold">
          {informe.cuarentena?.bytes_en_cuarentena == null
            ? t.no_disponible
            : formatoBytes(informe.cuarentena.bytes_en_cuarentena)}
        </p>
        <p className="text-[15px] text-[#4B5563]">{t.cuarentena_nota}</p>
      </Panel>
    </>
  );
}

export function Dashboard({
  informe,
  historial = [],
  onAnalizar,
  analizando = false,
  enVivo = false,
}: Props) {
  const [recurso, setRecurso] = useState<Recurso>("ram");
  const porcentajes = {
    ram: porcentajeRecurso(informe, "ram"),
    cpu: porcentajeRecurso(informe, "cpu"),
    disco: porcentajeRecurso(informe, "disco"),
  };
  const lecturas = historial.length > 0 ? historial : [informe];
  const serie = lecturas
    .flatMap((r) => porcentajeRecurso(r, recurso) ?? [])
    .slice(-MAX_LECTURAS);

  return (
    <section id="estado" className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Titular porcentajes={porcentajes} />
          <p className="text-[15px] text-[#4B5563]">
            {t.ultima_lectura}:{" "}
            <time data-testid="lectura-hora" dateTime={informe.generado_en}>
              {formatoFecha(informe.generado_en)}
            </time>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-11 items-center rounded-full border border-[#6B7280] bg-white px-5 text-[15px] text-[#111827]">
            {`${t.equipo} · ${t.so[informe.so]}`}
          </span>
          <button
            type="button"
            onClick={onAnalizar}
            disabled={analizando}
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#111827] px-6 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] disabled:opacity-50"
          >
            {analizando ? t.analizando : t.analizar}
          </button>
        </div>
      </header>

      <div className="space-y-4">
        <h3 className="text-[20px] font-semibold">
          {`${t.paso} 1 · ${t.paso1}`}
        </h3>
        <fieldset className="grid gap-4 md:grid-cols-3">
          <legend className="sr-only">{t.paso1}</legend>
          {RECURSOS.map((r) => (
            <TarjetaRecurso
              key={r}
              recurso={r}
              informe={informe}
              activa={recurso === r}
              onElegir={() => setRecurso(r)}
            />
          ))}
        </fieldset>
      </div>

      <div className="space-y-4">
        <h3 className="text-[20px] font-semibold">
          {`${t.paso} 2 · ${t.paso2}`}
        </h3>
        <div className="grid gap-4 lg:grid-cols-[540px_296px_1fr]">
          <Procesos informe={informe} recurso={recurso} enVivo={enVivo} />
          <Reparto informe={informe} recurso={recurso} />
          <Recomendacion informe={informe} />
        </div>
        <Panel className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-[17px] font-semibold">
              {`${t.historial_titulo} · ${NOMBRE[recurso]}`}
            </h4>
            <div className="flex items-center gap-4 text-[14px] text-[#4B5563]">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-sm"
                  style={{ background: COLOR_ANTERIOR[recurso] }}
                />
                {t.leyenda_anterior}
              </span>
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-sm"
                  style={{ background: COLOR[recurso] }}
                />
                {t.leyenda_actual}
              </span>
            </div>
          </div>
          {serie.length === 0 ? (
            <NoDisponible />
          ) : (
            <Histograma
              valores={serie}
              colorFuerte={COLOR[recurso]}
              colorClaro={COLOR_ANTERIOR[recurso]}
              etiqueta={`${t.historial_titulo} · ${NOMBRE[recurso]}: ${serie.length} ${t.lecturas}`}
              inicio={t.historial_inicio}
              ahora={t.historial_ahora}
            />
          )}
        </Panel>
      </div>

      <div className="space-y-4">
        <h3 className="text-[20px] font-semibold">
          {`${t.paso} 3 · ${t.paso3}`}
        </h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <TarjetasAccion informe={informe} />
        </div>
      </div>
    </section>
  );
}
