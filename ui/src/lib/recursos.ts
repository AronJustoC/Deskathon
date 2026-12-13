import type { ReportV1 } from "@/contrato/report_v1";
import { formatoBytes } from "@/formato";
import { textos } from "@/textos/es";

export type Recurso = "ram" | "cpu" | "disco";
export const RECURSOS: Recurso[] = ["ram", "cpu", "disco"];

/**
 * Módulos extra de la página Analizar y liberar (/liberar), además del análisis
 * con IA que montan todos los recursos. Ram y cpu no tienen más: sus acciones
 * solo salen del análisis. Las reglas fijas de disco son solo apoyo.
 */
export type Modulo = "recomendaciones" | "cuarentena";

/** Único lugar que dice qué módulos monta cada recurso. */
export const MODULOS_POR_RECURSO: Record<Recurso, readonly Modulo[]> = {
  disco: ["recomendaciones", "cuarentena"],
  ram: [],
  cpu: [],
};

export const tieneModulo = (recurso: Recurso, modulo: Modulo) =>
  MODULOS_POR_RECURSO[recurso].includes(modulo);

const CLAVE_RECURSO = "penguinops.recurso";

/** Recurso recordado en esta sesión del navegador; "disco" si no hay uno válido. */
export function recursoGuardado(): Recurso {
  const guardado = sessionStorage.getItem(CLAVE_RECURSO);
  return RECURSOS.find((r) => r === guardado) ?? "disco";
}

export function guardarRecurso(recurso: Recurso) {
  sessionStorage.setItem(CLAVE_RECURSO, recurso);
}

/** A partir de este porcentaje un recurso pasa de "Bien" a "Atención". */
export const UMBRAL_ATENCION = 80;

/** Porcentaje de uso (0–100) de un recurso, o null si el informe no lo trae. */
export function porcentajeRecurso(
  r: ReportV1,
  recurso: Recurso,
): number | null {
  if (recurso === "cpu") return r.cpu?.porcentaje ?? null;
  if (recurso === "ram") {
    const { usado_bytes, total_bytes } = r.ram ?? {};
    if (usado_bytes == null || !total_bytes) return null;
    return (usado_bytes / total_bytes) * 100;
  }
  const { libre_bytes, total_bytes } = r.disco ?? {};
  if (libre_bytes == null || !total_bytes) return null;
  return (1 - libre_bytes / total_bytes) * 100;
}

/** Texto de detalle bajo el nombre del recurso ("9,1 GB de 16 GB"). */
export function detalleRecurso(r: ReportV1, recurso: Recurso): string | null {
  const t = textos.dashboard;
  if (recurso === "cpu") {
    return r.cpu?.nucleos == null ? null : `${r.cpu.nucleos} ${t.nucleos}`;
  }
  if (recurso === "ram") {
    const { usado_bytes, total_bytes } = r.ram ?? {};
    if (usado_bytes == null || total_bytes == null) return null;
    return `${formatoBytes(usado_bytes)} ${t.de} ${formatoBytes(total_bytes)}`;
  }
  const { libre_bytes, total_bytes } = r.disco ?? {};
  if (libre_bytes == null || total_bytes == null) return null;
  return `${formatoBytes(total_bytes - libre_bytes)} ${t.de} ${formatoBytes(total_bytes)}`;
}

export type Reparto = {
  usado: number;
  libre: number;
  textoUsado: string;
  textoLibre: string;
};

/** Reparto usado/libre para la dona. Solo datos del contrato. */
export function repartoRecurso(r: ReportV1, recurso: Recurso): Reparto | null {
  const pct = porcentajeRecurso(r, recurso);
  if (pct == null) return null;
  if (recurso === "cpu") {
    return {
      usado: pct,
      libre: 100 - pct,
      textoUsado: `${pct.toFixed(1)}%`,
      textoLibre: `${(100 - pct).toFixed(1)}%`,
    };
  }
  const total =
    (recurso === "ram" ? r.ram?.total_bytes : r.disco?.total_bytes) ?? 0;
  const usado = (pct / 100) * total;
  return {
    usado,
    libre: total - usado,
    textoUsado: formatoBytes(Math.round(usado)),
    textoLibre: formatoBytes(Math.round(total - usado)),
  };
}
