import {
  Archive,
  CheckCircle,
  FileArchive,
  Package,
  Pulse,
  Shield,
  Sparkle,
} from "@phosphor-icons/react";

import { type ReactNode, useState } from "react";
import { Anillo } from "@/componentes/graficos/Anillo";
import { Dona } from "@/componentes/graficos/Dona";
import { Histograma } from "@/componentes/graficos/Histograma";
import {
  COLOR,
  COLOR_ANTERIOR,
  FONDO_RECURSO,
  PISTA,
} from "@/componentes/graficos/paleta";
import { ZonaCabecera } from "@/componentes/ZonaCabecera";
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
  /** Recurso elegido en el paso 1; lo controla App para filtrar recomendaciones. */
  recurso: Recurso;
  onElegirRecurso: (recurso: Recurso) => void;
};

// Textos de zonas y grupos de acción: locales a esta vista, como en Recomendaciones.
const etZonas = {
  consumo_titulo: "Qué lo consume",
  consumo_desc: "Procesos, reparto y tendencia del recurso elegido.",
  accion_titulo: "Qué puedes liberar",
  accion_desc: "Resumen por tipo. Revisa cada grupo antes de moverlo.",
  tipo: {
    cache: "Archivos temporales que el sistema vuelve a crear.",
    instalador: "Paquetes descargados que ya no necesitas.",
    archivo_grande: "Archivos grandes que puedes revisar.",
  },
} as const;

const ICONO_ACCION = {
  cache: Archive,
  instalador: Package,
  archivo_grande: FileArchive,
} as const;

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
        "rounded-[28px] bg-white p-7 shadow-[0_2px_16px_rgb(90_60_30/0.06)]",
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
    bien: "bg-[#FF6B3D]/12 text-[#C2410C]",
    atencion: "bg-[#C2410C] text-white",
    neutro: "bg-white/60 text-[#1F1F2E]",
    blanco: "bg-white/25 text-white",
  }[tono];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-[13px] font-medium tracking-[-0.005em]",
        estilos,
      )}
    >
      {children}
    </span>
  );
}

function Barra({ porcentaje, color }: { porcentaje: number; color: string }) {
  return (
    <div className="h-2 w-full rounded-full bg-white/60">
      <div
        className="h-2 rounded-full transition-[width] duration-500 ease-out"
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
    <p className="text-[15px] text-[#6B6B80]">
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
    <h2 className="text-[40px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#8A8A9E] max-sm:text-[32px]">
      {critico ? (
        <>
          {t.titular_pero}
          <strong className="font-semibold text-[#1F1F2E]">
            {t.atencion_frase[critico]}
          </strong>
        </>
      ) : (
        <>
          {t.titular_bien}
          <strong className="font-semibold text-[#1F1F2E]">
            {t.titular_bien_fuerte}
          </strong>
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
        "relative flex cursor-pointer flex-col gap-5 rounded-[28px] p-6 shadow-[0_1px_2px_rgb(15_15_40/0.04),0_8px_28px_rgb(15_15_40/0.06)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgb(15_15_40/0.05),0_16px_40px_rgb(15_15_40/0.10)] focus-within:ring-2 focus-within:ring-[#FF6B3D] focus-within:ring-offset-2",
        activa ? "text-white" : "text-[#1F1F2E]",
      )}
      style={{ background: activa ? "#111827" : FONDO_RECURSO[recurso] }}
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
  if (!visibles || visibles.length === 0) {
    cuerpo = <p className="text-[15px] text-[#6B6B80]">{t.sin_procesos}</p>;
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
                <span className="text-[#6B6B80]">{texto}</span>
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
          <span className="inline-flex shrink-0 items-center gap-2 text-[14px] text-[#6B6B80]">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-[#FF6B3D] motion-safe:animate-pulse"
            />
            {t.en_vivo}
          </span>
        )}
      </div>
      {cuerpo}
      {top && top.length > TOP_VISIBLES && (
        <button
          type="button"
          aria-expanded={todos}
          onClick={() => setTodos((v) => !v)}
          className="text-[15px] font-medium text-[#C2410C] underline underline-offset-4"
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
              <span className="text-[14px] text-[#6B6B80]">{t.libre}</span>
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
                  className="size-2.5 rounded-full bg-[#9A9AAE]/40"
                />
                {t.libre}
              </span>
              <span>{reparto.textoLibre}</span>
            </li>
          </ul>
        </>
      )}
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
    <Panel className="flex flex-col gap-4 bg-[#F6EFE3]">
      <h4 className="text-[17px] font-semibold">{t.recomendamos}</h4>
      {recs.length === 0 ? (
        <p className="text-[15px] text-[#6B6B80]">{t.nada_que_liberar}</p>
      ) : (
        <>
          <p className="text-[20px] font-semibold">
            {`${t.puedes_liberar} ${formatoBytes(total)}`}
          </p>
          <p className="text-[15px] text-[#6B6B80]">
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
            className="mt-auto inline-flex h-11 items-center justify-center rounded-full bg-[#1C1C22] px-6 transition-[background-color,transform] duration-150 ease-out hover:bg-[#33333D] active:scale-[0.98] text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B3D]"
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
  const tipos = (["cache", "instalador", "archivo_grande"] as const).filter(
    (tipo) => recs.some((r) => r.tipo === tipo),
  );
  const cuarentenaActiva = informe.cuarentena?.bytes_en_cuarentena != null;
  if (tipos.length === 0 && !cuarentenaActiva) {
    return (
      <Panel className="flex items-center gap-4">
        <CheckCircle
          aria-hidden="true"
          weight="duotone"
          className="size-8 text-[#C2410C]"
        />
        <p className="text-[17px] font-semibold text-[#1F1F2E]">
          {t.sin_elementos}
        </p>
      </Panel>
    );
  }
  return (
    <>
      {tipos.map((tipo) => {
        const grupo = recs.filter((r) => r.tipo === tipo);
        const suma = grupo.reduce((s, r) => s + r.tamano_bytes, 0);
        const seguro = grupo.every((r) => r.riesgo === "bajo");
        const Icono = ICONO_ACCION[tipo];
        return (
          <Panel key={tipo} className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <Icono
                aria-hidden="true"
                weight="duotone"
                className="size-8 text-[#C2410C]"
              />
              {grupo.length > 0 && (
                <Chip tono={seguro ? "bien" : "atencion"}>
                  {seguro ? t.seguro : t.revisar}
                </Chip>
              )}
            </div>
            <h4 className="text-[17px] font-semibold">
              {textos.recomendaciones.tipo[tipo]}
            </h4>
            <p className="text-[15px] text-[#6B6B80]">{etZonas.tipo[tipo]}</p>
            <p
              className={cn(
                "font-semibold leading-none",
                grupo.length === 0
                  ? "text-[17px] text-[#6B6B80]"
                  : "text-[28px]",
              )}
            >
              {grupo.length === 0 ? t.sin_elementos : formatoBytes(suma)}
            </p>
            {grupo.length > 0 && (
              <a
                href="#recomendaciones"
                className="mt-auto inline-flex h-11 items-center justify-center rounded-full bg-[#F5F0E8] px-6 transition-[background-color,transform] duration-150 ease-out hover:bg-[#EDE6DA] active:scale-[0.98] text-[15px] font-medium text-[#1F1F2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B3D]"
              >
                {textos.recomendaciones.ver_detalle}
              </a>
            )}
          </Panel>
        );
      })}
      {cuarentenaActiva && (
        <Panel className="flex flex-col gap-3 bg-[#F5F0E8]">
          <Shield
            aria-hidden="true"
            weight="duotone"
            className="size-8 text-[#1F1F2E]"
          />
          <h4 className="text-[17px] font-semibold">
            {textos.cuarentena.titulo}
          </h4>
          <p className="text-[28px] leading-none font-semibold">
            {formatoBytes(informe.cuarentena?.bytes_en_cuarentena ?? 0)}
          </p>
          <p className="text-[15px] text-[#6B6B80]">{t.cuarentena_nota}</p>
        </Panel>
      )}
    </>
  );
}

export function Dashboard({
  informe,
  historial = [],
  onAnalizar,
  analizando = false,
  enVivo = false,
  recurso,
  onElegirRecurso,
}: Props) {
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
    <section id="estado" className="space-y-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Titular porcentajes={porcentajes} />
          <p className="text-[15px] text-[#6B6B80]">
            {t.ultima_lectura}:{" "}
            <time data-testid="lectura-hora" dateTime={informe.generado_en}>
              {formatoFecha(informe.generado_en)}
            </time>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-10 items-center rounded-full bg-white/60 px-5 text-[15px] backdrop-blur-xl font-medium text-[#1F1F2E] ring-1 ring-white/70">
            {`${t.equipo} · ${t.so[informe.so]}`}
          </span>
          <button
            type="button"
            onClick={onAnalizar}
            disabled={analizando}
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#1C1C22] px-6 transition-[background-color,transform] duration-150 ease-out hover:bg-[#33333D] active:scale-[0.98] text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B3D] disabled:opacity-50"
          >
            {analizando ? t.analizando : t.analizar}
          </button>
        </div>
      </header>

      <div className="space-y-5">
        <fieldset className="grid gap-4 md:grid-cols-3">
          <legend className="sr-only">{t.paso1}</legend>
          {RECURSOS.map((r) => (
            <TarjetaRecurso
              key={r}
              recurso={r}
              informe={informe}
              activa={recurso === r}
              onElegir={() => onElegirRecurso(r)}
            />
          ))}
        </fieldset>
      </div>

      <div className="space-y-6">
        <ZonaCabecera
          id="zona-consumo"
          icono={Pulse}
          titulo={etZonas.consumo_titulo}
          descripcion={etZonas.consumo_desc}
        />
        {/* Procesos solo existen para ram/cpu; Recomendacion (archivos) solo para disco. */}
        <div
          className={cn(
            "grid gap-4",
            recurso === "disco"
              ? "lg:grid-cols-2"
              : "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]",
          )}
        >
          {recurso !== "disco" && (
            <Procesos informe={informe} recurso={recurso} enVivo={enVivo} />
          )}
          <Reparto informe={informe} recurso={recurso} />
          {recurso === "disco" && <Recomendacion informe={informe} />}
        </div>
        <Panel className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-[17px] font-semibold">
              {`${t.historial_titulo} · ${NOMBRE[recurso]}`}
            </h4>
            <div className="flex items-center gap-4 text-[14px] text-[#6B6B80]">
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

      {recurso === "disco" && (
        <div className="space-y-6">
          <ZonaCabecera
            id="zona-accion"
            icono={Sparkle}
            titulo={etZonas.accion_titulo}
            descripcion={etZonas.accion_desc}
          />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <TarjetasAccion informe={informe} />
          </div>
        </div>
      )}
    </section>
  );
}
