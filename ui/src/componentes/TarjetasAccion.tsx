import {
  Archive,
  CheckCircle,
  FileArchive,
  Package,
  Shield,
} from "@phosphor-icons/react";
import { BOTON_SECUNDARIO } from "@/componentes/controles";
import { Chip, Panel } from "@/componentes/Panel";
import { buttonVariants } from "@/componentes/ui/button";
import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { cn } from "@/lib/utils";
import { textos } from "@/textos/es";

const t = textos.dashboard;

const TIPOS = ["cache", "instalador", "archivo_grande"] as const;

const ICONO_ACCION = {
  cache: Archive,
  instalador: Package,
  archivo_grande: FileArchive,
} as const;

const DESCRIPCION_TIPO = {
  cache: "Archivos temporales que el sistema vuelve a crear.",
  instalador: "Paquetes descargados que ya no necesitas.",
  archivo_grande: "Archivos grandes que puedes revisar.",
} as const;

/** Una tarjeta por tipo de recomendación (más cuarentena); una sola si no hay nada. */
export function TarjetasAccion({ informe }: { informe: ReportV1 }) {
  const recs = informe.recomendaciones ?? [];
  const tipos = TIPOS.filter((tipo) => recs.some((r) => r.tipo === tipo));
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
              <Chip tono={seguro ? "bien" : "atencion"}>
                {seguro ? t.seguro : t.revisar}
              </Chip>
            </div>
            <h3 className="text-[17px] font-semibold">
              {textos.recomendaciones.tipo[tipo]}
            </h3>
            <p className="text-[15px] text-[#6B6B80]">
              {DESCRIPCION_TIPO[tipo]}
            </p>
            <p className="text-[28px] leading-none font-semibold">
              {formatoBytes(suma)}
            </p>
            <a
              href="/liberar"
              className={cn(buttonVariants(), BOTON_SECUNDARIO, "mt-auto")}
            >
              {textos.recomendaciones.ver_detalle}
            </a>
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
          <h3 className="text-[17px] font-semibold">
            {textos.cuarentena.titulo}
          </h3>
          <p className="text-[28px] leading-none font-semibold">
            {formatoBytes(informe.cuarentena?.bytes_en_cuarentena ?? 0)}
          </p>
          <p className="text-[15px] text-[#6B6B80]">{t.cuarentena_nota}</p>
        </Panel>
      )}
    </>
  );
}
