import type { Recurso } from "@/lib/recursos";

// Hex porque SVG no resuelve var() en fill/stroke.
export const COLOR: Record<Recurso, string> = {
  ram: "#2563EB",
  cpu: "#15803D",
  disco: "#B45309",
};
export const COLOR_ANTERIOR: Record<Recurso, string> = {
  ram: "#B9BBEE",
  cpu: "#9FD0CB",
  disco: "#E3C98F",
};
export const PISTA = "#E5E7EB";
export const TINTA = "#111827";
